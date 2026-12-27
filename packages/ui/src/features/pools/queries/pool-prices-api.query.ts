import { getPoolV2 } from '@curvefi/prices-api/pools'
import { queryFactory } from '@ui/features/queries/factory'
import { poolApiValidationSuite } from '@ui/lib/validation/prices-api-validation'
import type { FieldsOf } from '@ui/lib/validation/types'

type PoolQuery = Parameters<typeof getPoolV2>[0]
type PoolParams = FieldsOf<PoolQuery>

export const {
  useQuery: usePoolPricesApi,
  fetchQuery: fetchPoolPricesApi,
  invalidate: invalidatePoolPricesApi,
} = queryFactory({
  queryKey: ({ chainId, poolAddress }: PoolParams) =>
    ({ name: 'pool-prices-api', chainId, poolAddress, version: 1 }) as const,
  queryFn: async (params: PoolQuery, options) => await getPoolV2(params, options),
  validationSuite: poolApiValidationSuite,
  category: 'dex.pool',
})
