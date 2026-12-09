import { getMarkets } from '@curvefi/prices-api/crvusd'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useCrvUsdMarkets } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'crvusd-markets' }) as const,
  queryFn: () => getMarkets('ethereum', { per_page: 100 }),
  validationSuite: EmptyValidationSuite,
})
