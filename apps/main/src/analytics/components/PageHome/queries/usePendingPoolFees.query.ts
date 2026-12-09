import { listPoolChains } from '@curvefi/prices-api/pools'
import { getCushions } from '@curvefi/prices-api/revenue'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

/** Admin fees sitting in pools on every chain, not yet claimed for veCRV. A chain that fails is left out. */
const getPendingPoolFees = async () => {
  const chains = await listPoolChains()
  const perChain = await Promise.allSettled(
    chains.map(async ({ name }) => (await getCushions(name)).map(x => ({ ...x, chain: name }))),
  )
  return perChain.flatMap(x => (x.status === 'fulfilled' ? x.value : []))
}

export const { useQuery: usePendingPoolFees } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'dao-fees-pending' }) as const,
  queryFn: getPendingPoolFees,
  validationSuite: EmptyValidationSuite,
})
