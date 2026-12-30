import { getPoolMetadata, type GetPoolMetadataParams } from '@curvefi/prices-api/pools'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { pricesApiContractValidationGroup } from '@ui/lib/validation/prices-api-validation'
import { type FieldsOf } from '@ui/lib/validation/types'

type PoolMetadataParams = FieldsOf<GetPoolMetadataParams>

export const { useQuery: usePoolMetadata } = queryFactory({
  queryKey: ({ blockchainId, poolAddress }: PoolMetadataParams) =>
    ({ name: 'pool-metadata', blockchainId, poolAddress, version: 1 }) as const,
  queryFn: async ({ blockchainId, poolAddress }: GetPoolMetadataParams, options) =>
    getPoolMetadata({ blockchainId, poolAddress }, options),
  validationSuite: createValidationSuite(({ blockchainId, poolAddress }: PoolMetadataParams) => {
    pricesApiContractValidationGroup({ blockchainId, contractAddress: poolAddress })
  }),
  category: 'dex.poolParams',
})
