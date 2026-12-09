import { getAllMarkets } from '@curvefi/prices-api/llamalend'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useLendMarkets } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'llamalend-all-markets' }) as const,
  queryFn: () => getAllMarkets({ per_page: 100 }),
  validationSuite: EmptyValidationSuite,
})
