import { formatUnits, parseAbi, parseUnits } from 'viem'
import { getGauges } from '@curvefi/prices-api/gauge'
import { getWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import { MAINNET_CRV_ADDRESS } from '@evm-ui/utils'
import { Chain } from '@primitives/network.utils'
import { notFalsy } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { multicall } from '@wagmi/core'

/** Liquid lockers and the protocol that issues each, as named in the Governance holder list. */
export const LIQUID_LOCKERS = [
  { symbol: 'cvxCRV', protocol: 'Convex' },
  { symbol: 'sdCRV', protocol: 'Stake DAO' },
  { symbol: 'yCRV', protocol: 'Yearn' },
] as const

/** Size of the sale the peg is quoted for, in wrapper tokens. */
export const PEG_SIZE = 10_000

const POOL_ABI = parseAbi([
  'function get_dy(int128 i, int128 j, uint256 dx) view returns (uint256)',
  'function balances(uint256 i) view returns (uint256)',
])

/** Each wrapper's deepest CRV pool on Ethereum (found through its live gauge), what selling PEG_SIZE of it returns in CRV, and the pool balances. */
const getLiquidLockers = async () => {
  const config = getWagmiConfig()
  if (!config) throw new Error('Wagmi config is not initialized')
  const gauges = await getGauges()
  const pools = notFalsy(
    ...LIQUID_LOCKERS.map(({ symbol, protocol }) => {
      const pool = gauges
        .filter(g => !g.killed && g.pool?.chain === 'ethereum' && g.tokens?.length === 2)
        .filter(g => g.tokens!.some(x => x.address.toLowerCase() === MAINNET_CRV_ADDRESS.toLowerCase()))
        .filter(g => g.tokens!.some(x => x.symbol === symbol))
        .toSorted((a, b) => b.pool!.tvlUsd - a.pool!.tvlUsd)[0]
      if (!pool) return undefined
      const tokens = pool.tokens!
      const crv = tokens.findIndex(x => x.address.toLowerCase() === MAINNET_CRV_ADDRESS.toLowerCase())
      return {
        symbol,
        protocol,
        address: pool.pool!.address,
        crv,
        wrapper: 1 - crv,
        decimals: tokens.map(x => x.precision),
      }
    }),
  )

  const results = await multicall(config, {
    chainId: Chain.Ethereum,
    allowFailure: true,
    contracts: pools.flatMap(({ address, crv, wrapper, decimals }) => [
      {
        address,
        abi: POOL_ABI,
        functionName: 'get_dy',
        args: [BigInt(wrapper), BigInt(crv), parseUnits(`${PEG_SIZE}`, decimals[wrapper])],
      },
      { address, abi: POOL_ABI, functionName: 'balances', args: [BigInt(crv)] },
      { address, abi: POOL_ABI, functionName: 'balances', args: [BigInt(wrapper)] },
    ]),
  })
  const value = (index: number, decimals: number) =>
    results[index].status === 'success' ? Number(formatUnits(results[index].result, decimals)) : undefined

  return pools.map(({ symbol, protocol, address, crv, wrapper, decimals }, i) => ({
    symbol,
    protocol,
    pool: address,
    crvOut: value(3 * i, decimals[crv]),
    crvBalance: value(3 * i + 1, decimals[crv]),
    wrapperBalance: value(3 * i + 2, decimals[wrapper]),
  }))
}

export const { useQuery: useLiquidLockers } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'liquid-lockers' }) as const,
  queryFn: getLiquidLockers,
  validationSuite: EmptyValidationSuite,
})
