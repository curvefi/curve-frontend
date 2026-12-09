import { listPoolChains, listPools } from '@curvefi/prices-api/pools'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

/** Pools below this TVL can show huge APYs that a real deposit would dilute away. */
export const MIN_TVL_USD = 1_000_000
export const COUNT = 5

/** Their fees go to Yield Basis LPs and veYB holders, so a plain Curve deposit is not how to earn them. */
const isYieldBasis = (name: string) => /yield basis|^yb\b/i.test(name)
/** Pools to ask each chain for, so enough are left once Yield Basis is out. */
const PER_CHAIN = 2 * COUNT

/**
 * Pools that pay the most across all chains, ranked like the DEX pool list: last week's fees as a yearly rate,
 * CRV at no boost, and other incentives.
 */
const getTopPoolYields = async () => {
  const chains = await listPoolChains()
  const perChain = await Promise.all(
    chains.map(async ({ name, chainId }) =>
      (
        await listPools({
          chainId,
          minTvl: MIN_TVL_USD,
          sortBy: 'aggregate_apr',
          sortDirection: 'desc',
          pagination: PER_CHAIN,
        })
      ).pools.map(pool => {
        const incentivesApr = pool.extraRewardsApr.reduce((sum, x) => sum + x.apr, 0)
        return {
          ...pool,
          blockchainId: name,
          incentivesApr,
          totalApr: (pool.baseWeeklyApr ?? 0) + (pool.crvApr ?? 0) + incentivesApr,
        }
      }),
    ),
  )
  return perChain
    .flat()
    .filter(pool => !isYieldBasis(pool.name))
    .toSorted((a, b) => b.totalApr - a.totalApr)
    .slice(0, COUNT)
}

export const { useQuery: useTopPoolYields } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'top-pool-yields', by: 'total' }) as const,
  queryFn: getTopPoolYields,
  validationSuite: EmptyValidationSuite,
})
