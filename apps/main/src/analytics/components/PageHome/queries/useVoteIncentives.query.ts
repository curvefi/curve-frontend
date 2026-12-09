import { erc20Abi, parseAbi } from 'viem'
import { z } from 'zod/v4'
import { getWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import { fetchJson } from '@primitives/fetch.utils'
import { Chain } from '@primitives/network.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { multicall } from '@wagmi/core'
import { getHistoricalPrices } from './defillama'

/** Votium v2 on Ethereum (Curve gauges), as used by votium.app; source in oo-00/Votium contracts/Votium.sol. */
const VOTIUM = '0x63942E31E98f1833A234077f47880A66136a2D1e'
const VOTIUM_ABI = parseAbi([
  'function gaugesLength(uint256 round) view returns (uint256)',
  'function roundGauges(uint256 round, uint256 index) view returns (address)',
  'function incentivesLength(uint256 round, address gauge) view returns (uint256)',
  'function viewIncentive(uint256 round, address gauge, uint256 index) view returns ((address token, uint256 amount, uint256 maxPerVote, uint256 distributed, uint256 recycled, address depositor, address[] excluded))',
])
const ROUND_SECONDS = 14 * 86_400
const WEEK_SECONDS = 7 * 86_400
/** Votium.sol: round = epoch / 2 weeks - 1348. */
const VOTIUM_GENESIS = 1348
export const ROUNDS = 10

const roundStart = (round: number) => (round + VOTIUM_GENESIS) * ROUND_SECONDS

/** One Multicall3 request per call; batchSize 0 stops viem splitting it into many eth_calls. */
const read = <T>(contracts: readonly unknown[]) => {
  const config = getWagmiConfig()
  if (!config) throw new Error('Wagmi config is not initialized')
  return multicall(config, {
    chainId: Chain.Ethereum,
    allowFailure: false,
    batchSize: 0,
    contracts: contracts as never,
  }) as Promise<T[]>
}

/** USD deposited on Votium per round for the last ROUNDS rounds, read from contract state (4 multicalls + 1 decimals call). */
const getVotiumRounds = async (rounds: number[]) => {
  const gaugeCounts = await read<bigint>(
    rounds.map(round => ({ address: VOTIUM, abi: VOTIUM_ABI, functionName: 'gaugesLength', args: [BigInt(round)] })),
  )
  const roundGauges = rounds.flatMap((round, r) =>
    Array.from({ length: Number(gaugeCounts[r]) }, (_, index) => ({ round, index })),
  )
  const gauges = await read<`0x${string}`>(
    roundGauges.map(({ round, index }) => ({
      address: VOTIUM,
      abi: VOTIUM_ABI,
      functionName: 'roundGauges',
      args: [BigInt(round), BigInt(index)],
    })),
  )
  const incentiveCounts = await read<bigint>(
    roundGauges.map(({ round }, i) => ({
      address: VOTIUM,
      abi: VOTIUM_ABI,
      functionName: 'incentivesLength',
      args: [BigInt(round), gauges[i]],
    })),
  )
  const keys = roundGauges.flatMap(({ round }, i) =>
    Array.from({ length: Number(incentiveCounts[i]) }, (_, index) => ({ round, gauge: gauges[i], index })),
  )
  const incentives = await read<{ token: `0x${string}`; amount: bigint }>(
    keys.map(({ round, gauge, index }) => ({
      address: VOTIUM,
      abi: VOTIUM_ABI,
      functionName: 'viewIncentive',
      args: [BigInt(round), gauge, BigInt(index)],
    })),
  )
  const tokens = [...new Set(incentives.map(x => x.token.toLowerCase() as `0x${string}`))]
  const decimals = await read<number>(tokens.map(address => ({ address, abi: erc20Abi, functionName: 'decimals' })))
  const decimalsOf = new Map(tokens.map((token, i) => [token, decimals[i]]))

  const wanted: Record<string, number[]> = {}
  incentives.forEach(({ token }, i) => {
    const key = token.toLowerCase()
    wanted[key] = [...new Set([...(wanted[key] ?? []), roundStart(keys[i].round)])]
  })
  const priceOf = await getHistoricalPrices(wanted)

  return rounds.map(round => {
    const start = roundStart(round)
    const usd = incentives
      .filter((_, i) => keys[i].round === round)
      .reduce((sum, { token, amount }) => {
        const price = priceOf(token, start) ?? 0 // shortcut: unpriced tokens count as $0; show a "priced share" if it matters
        return sum + (Number(amount) / 10 ** decimalsOf.get(token.toLowerCase() as `0x${string}`)!) * price
      }, 0)
    return { round, time: start * 1000, usd }
  })
}

const VOTEMARKET_HOST = 'https://raw.githubusercontent.com/stake-dao'
const votemarketWeekSchema = z.object({ totalDepositedUSD: z.number() })
const votemarketStatsSchema = z.object({ usd_total_incentives_distributed: z.object({ curve: z.number() }) })

/**
 * shortcut: Stake DAO numbers its weekly files without dates; file N covers the week starting (N + 2698) weeks
 * after 1970, fitted against their dated history (file 194 = 2025-06-05). Ask Stake DAO for dated files before shipping.
 */
const votemarketWeekFile = (weekStart: number) => weekStart / WEEK_SECONDS - 2698

/** USD deposited on Votemarket for Curve gauges per week; weeks not published yet are skipped. */
const getVotemarketWeeks = async (weekStarts: number[]) =>
  (
    await Promise.allSettled(
      weekStarts.map(async weekStart => {
        const raw = await fetchJson(
          `${VOTEMARKET_HOST}/votemarket-analytics/main/analytics/votemarket-analytics/curve/${votemarketWeekFile(weekStart)}.json`,
        )
        return { weekStart, usd: votemarketWeekSchema.parse(raw).totalDepositedUSD }
      }),
    )
  )
    .filter(r => r.status === 'fulfilled')
    .map(r => r.value)

const getVoteIncentives = async () => {
  const lastRound = Math.floor(Date.now() / 1000 / ROUND_SECONDS) - VOTIUM_GENESIS
  const rounds = Array.from({ length: ROUNDS }, (_, i) => lastRound - ROUNDS + 1 + i)
  const weekStarts = rounds.flatMap(round => [roundStart(round), roundStart(round) + WEEK_SECONDS])

  const [votium, votemarket, stats] = await Promise.all([
    getVotiumRounds(rounds),
    getVotemarketWeeks(weekStarts),
    fetchJson(`${VOTEMARKET_HOST}/api/main/api/votemarket/votemarket_stats.json`).then(x =>
      votemarketStatsSchema.parse(x),
    ),
  ])

  return {
    rounds: votium.map(({ round, time, usd }) => ({
      round,
      time,
      votium: usd,
      votemarket: votemarket
        .filter(w => Math.floor(w.weekStart / ROUND_SECONDS) - VOTIUM_GENESIS === round)
        .reduce((sum, w) => sum + w.usd, 0),
    })),
    votemarketLifetimeUsd: stats.usd_total_incentives_distributed.curve,
  }
}

export const { useQuery: useVoteIncentives } = queryFactory({
  category: 'analytics.external',
  queryKey: () => ({ name: 'vote-incentives', rounds: ROUNDS }) as const,
  queryFn: getVoteIncentives,
  validationSuite: EmptyValidationSuite,
})
