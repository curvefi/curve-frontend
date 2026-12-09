import { getCrvUsdWeekly } from '@curvefi/prices-api/revenue'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useCrvUsdWeeklyFees } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'dao-fees-crvusd-weekly' }) as const,
  queryFn: () => getCrvUsdWeekly(),
  validationSuite: EmptyValidationSuite,
})
