import { listPoolChains, listPools } from '@curvefi/prices-api/pools'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

/** Pools below this TVL can show huge APYs that a real deposit would dilute away. */
const MIN_TVL_USD = 1_000_000
const COUNT = 6

/** Highest base APY pools across all chains, from the same API as the DEX pool list. */
const getTopPoolYields = async () => {
  const chains = await listPoolChains()
  const perChain = await Promise.all(
    chains.map(async ({ name, chainId }) =>
      (
        await listPools({
          chainId,
          minTvl: MIN_TVL_USD,
          sortBy: 'base_weekly_apr',
          sortDirection: 'desc',
          pagination: COUNT,
        })
      ).pools.map(pool => ({ ...pool, blockchainId: name })),
    ),
  )
  return perChain
    .flat()
    .toSorted((a, b) => (b.baseWeeklyApr ?? 0) - (a.baseWeeklyApr ?? 0))
    .slice(0, COUNT)
}

export const { useQuery: useTopPoolYields } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'top-pool-yields' }) as const,
  queryFn: getTopPoolYields,
  validationSuite: EmptyValidationSuite,
})
