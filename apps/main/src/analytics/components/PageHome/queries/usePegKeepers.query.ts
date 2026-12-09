import { getKeepers } from '@curvefi/prices-api/crvusd'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: usePegKeepers } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'crvusd-pegkeepers' }) as const,
  queryFn: () => getKeepers('ethereum'),
  validationSuite: EmptyValidationSuite,
})
