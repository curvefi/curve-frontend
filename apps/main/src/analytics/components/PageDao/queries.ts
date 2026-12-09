import { useMemo } from 'react'
import { useStatsVecrvQuery } from '@/dao/entities/stats-vecrv'
import { getSupply } from '@curvefi/prices-api/dao'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { MAINNET_CRV_ADDRESS } from '@evm-ui/utils'
import { Chain } from '@primitives/network.utils'
import { maybe } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

const SUPPLY_DAYS = 365

/** Daily CRV locked in veCRV as a percentage of circulating CRV. Time in unix ms. */
export const { useQuery: useLockedShare } = queryFactory({
  category: 'analytics.chart',
  queryKey: ({ days = SUPPLY_DAYS }: { days?: number }) => ({ name: 'dao-locked-share', days }) as const,
  queryFn: async ({ days = SUPPLY_DAYS }: { days?: number }) =>
    (await getSupply(days))
      .map(x => ({ time: x.timestamp, lockedPct: (100 * Number(x.crvEscrowed)) / Number(x.circulatingSupply) }))
      .toSorted((a, b) => a.time - b.time),
  validationSuite: EmptyValidationSuite,
})

/**
 * USD value of all veCRV, priced on Ethereum whatever chain the wallet is on
 * (the Governance page reads the wallet chain and shows 0% elsewhere).
 */
export const useVeCrvUsd = () => {
  const stats = useStatsVecrvQuery({})
  const crvPrice = useTokenUsdRate({ chainId: Chain.Ethereum, tokenAddress: MAINNET_CRV_ADDRESS })
  const value = stats.data && crvPrice.data ? Number(stats.data.totalVeCrv) * crvPrice.data : undefined
  return useMemo(
    () => ({ data: value, isLoading: stats.isLoading || crvPrice.isLoading, error: stats.error ?? crvPrice.error }),
    [value, stats.isLoading, crvPrice.isLoading, stats.error, crvPrice.error],
  )
}

/** veCRV needed to create a DAO proposal. */
export const PROPOSAL_MIN_VECRV = 2500

export const WEEKS_PER_YEAR = 52
export const WEEK_MS = 7 * 86_400_000

/** A week's distribution as a yearly rate on today's veCRV value, in percent. */
export const weeklyToApr = (feesUsd: number, veCrvUsd: number) => (100 * WEEKS_PER_YEAR * feesUsd) / veCrvUsd

const ROUND_MS = 2 * WEEK_MS

type IncentiveRound = { time: number; votium: number; votemarket: number }

/** Vote incentives paid per week of the 2-week round that contains `time` (unix ms), undefined outside the data. */
export const weeklyIncentivesAt = (rounds: IncentiveRound[], time: number) =>
  maybe(
    rounds.find(r => time >= r.time && time < r.time + ROUND_MS),
    r => (r.votium + r.votemarket) / 2,
  )

/** Average weekly vote incentives over the last two finished rounds (4 weeks). */
export const recentWeeklyIncentives = (rounds: IncentiveRound[], now: number) => {
  const done = rounds.filter(r => r.time + ROUND_MS <= now).slice(-2)
  return done.length ? done.reduce((a, r) => a + r.votium + r.votemarket, 0) / (2 * done.length) : undefined
}
