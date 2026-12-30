import { getPoolActivity, type GetPoolActivityParams } from '@curvefi/prices-api/pools'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { pricesApiContractValidationGroup } from '@ui/lib/validation/prices-api-validation'
import type { FieldsOf } from '@ui/lib/validation/types'

type PoolActivityParams = FieldsOf<GetPoolActivityParams>

export const { useQuery: usePoolActivityQuery } = queryFactory({
  queryKey: ({ blockchainId, poolAddress, page, perPage, kinds }: PoolActivityParams) =>
    ({ name: 'pool-activity', blockchainId, poolAddress, page, perPage, kinds }) as const,
  queryFn: getPoolActivity,
  validationSuite: createValidationSuite(({ blockchainId, poolAddress }: PoolActivityParams) => {
    pricesApiContractValidationGroup({ blockchainId, contractAddress: poolAddress })
  }),
  category: 'dex.pool',
})
