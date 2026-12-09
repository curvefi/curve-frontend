import { getPoolsWeekly } from '@curvefi/prices-api/revenue'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: usePoolsWeeklyFees } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'dao-fees-pools-weekly' }) as const,
  queryFn: () => getPoolsWeekly(),
  validationSuite: EmptyValidationSuite,
})
