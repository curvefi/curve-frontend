import { getByChain } from '@curvefi/prices-api/revenue'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useChainFees } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'chain-fees' }) as const,
  queryFn: () => getByChain(),
  validationSuite: EmptyValidationSuite,
})
