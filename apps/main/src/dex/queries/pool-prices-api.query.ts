import { getPoolV2 } from '@curvefi/prices-api/pools'
import { poolApiValidationSuite } from '@evm-ui/queries/validation/contract-validation'
import { FetchError } from '@primitives/fetch.utils'
import { queryFactory } from '@ui/features/queries/factory'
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
  queryFn: async (params: PoolQuery) => {
    try {
      return await getPoolV2(params)
    } catch (error) {
      if (error instanceof FetchError && error.status === 404) return null
      throw error
    }
  },
  validationSuite: poolApiValidationSuite,
  category: 'dex.pool',
})
