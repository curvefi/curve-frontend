import { getCowSwapSettlements } from '@curvefi/prices-api/revenue'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

/** When the fee collector last swapped collected fees into crvUSD on CoW Swap (unix ms), undefined if none recently. */
export const { useQuery: useLastFeeConversion } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'dao-fees-last-conversion' }) as const,
  queryFn: async () => {
    const times = (await getCowSwapSettlements()).map(x => x.timestamp)
    return times.length ? Math.max(...times) : null
  },
  validationSuite: EmptyValidationSuite,
})
