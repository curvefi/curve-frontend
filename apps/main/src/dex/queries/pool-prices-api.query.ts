import { getPoolV2 } from '@curvefi/prices-api/pools'
import type { PoolParams, PoolQuery } from '@evm-ui/queries/query-types'
import { poolValidationSuite } from '@evm-ui/queries/validation/pool-validation'
import { FetchError } from '@primitives/fetch.utils'
import { queryFactory } from '@ui/features/queries/factory'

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
  validationSuite: poolValidationSuite,
  category: 'dex.pool',
})
