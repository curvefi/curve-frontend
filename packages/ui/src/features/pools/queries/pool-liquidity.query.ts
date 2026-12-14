import { getPoolLiquidityEvents, GetPoolLiquidityEventsParams } from '@curvefi/prices-api/pools'
import { queryFactory } from '@ui/features/queries/factory'
import { DEFAULT_PAGE_SIZE, DEFAULT_PAGE_START_INDEX } from '@ui/features/tables/data-table.utils'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { pricesApiContractValidationGroup } from '@ui/lib/validation/prices-api-validation'
import { type FieldsOf } from '@ui/lib/validation/types'

type PoolLiquidityEventsParams = FieldsOf<GetPoolLiquidityEventsParams>

export const { useQuery: usePoolLiquidityEvents } = queryFactory({
  queryKey: ({ blockchainId, poolAddress, page, perPage }: PoolLiquidityEventsParams) =>
    ({ name: 'pool-liquidity-events', blockchainId, poolAddress, page, perPage }) as const,
  queryFn: async ({
    blockchainId,
    poolAddress,
    page = DEFAULT_PAGE_START_INDEX,
    perPage = DEFAULT_PAGE_SIZE,
  }: GetPoolLiquidityEventsParams) => getPoolLiquidityEvents({ blockchainId, poolAddress, page, perPage }),
  validationSuite: createValidationSuite(({ blockchainId, poolAddress }: PoolLiquidityEventsParams) => {
    pricesApiContractValidationGroup({ blockchainId, contractAddress: poolAddress })
  }),
  category: 'dex.pool',
})
