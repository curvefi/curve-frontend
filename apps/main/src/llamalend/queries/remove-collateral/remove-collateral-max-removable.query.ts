import { getLoanImplementation } from '@/llamalend/queries/market/market.query-helpers'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketQuery, UserQuery } from '@evm-ui/queries/query-types'
import { llamaApiValidationSuite } from '@evm-ui/queries/validation/curve-api-validation'
import type { Decimal } from '@primitives/decimal.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { type FieldsOf } from '@ui/lib/validation/types'

type MaxRemovableQuery<T = IChainId> = UserMarketQuery<T> & UserQuery
type MaxRemovableParams<T = IChainId> = FieldsOf<MaxRemovableQuery<T>>

export const {
  useQuery: useMaxRemovableCollateral,
  getQueryOptions: getMaxRemovableCollateralOptions,
  reset: invalidateMaxRemovableCollateral,
} = queryFactory({
  queryKey: ({ chainId, marketId, userAddress }: MaxRemovableParams) =>
    ({ name: 'maxRemovable', chainId, marketId, userAddress }) as const,
  queryFn: async ({ marketId }: MaxRemovableQuery) => (await getLoanImplementation(marketId).maxRemovable()) as Decimal,
  category: 'llamalend.removeCollateral',
  validationSuite: llamaApiValidationSuite,
})
