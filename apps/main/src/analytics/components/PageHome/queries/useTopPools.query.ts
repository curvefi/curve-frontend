import { getTopPools } from '@curvefi/prices-api/revenue'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'

type TopPoolsQuery = { chain: string }
type TopPoolsParams = FieldsOf<TopPoolsQuery>

export const { useQuery: useTopPools } = queryFactory({
  category: 'analytics.chart',
  queryKey: ({ chain }: TopPoolsParams) => ({ name: 'top-pools-by-fees', chain }) as const,
  queryFn: ({ chain }: TopPoolsQuery) => getTopPools(chain, 10),
  validationSuite: EmptyValidationSuite,
  keepPreviousData: true,
})
