import { getUserMarketCollateralEvents, type UserCollateralEvents } from '@curvefi/prices-api/lending'
import type { UserQuery, ContractQuery } from '@evm-ui/queries/query-types'
import { queryFactory } from '@ui/features/queries/factory'
import { FieldsOf } from '@ui/lib/validation/types'
import { fetchWithPendingTxs } from './pending-txs'
import { userCollateralEventsValidationSuite } from './validation/user-collateral-events-validation'

type UserLendCollateralEventsQuery = UserQuery & ContractQuery
type UserLendCollateralEventsParams = FieldsOf<UserLendCollateralEventsQuery>

export const {
  useQuery: useUserLendCollateralEventsQuery,
  invalidate: invalidateUserLendCollateralEventsQuery,
  getQueryOptions: getUserLendCollateralEventsOptions,
  reset: resetUserLendCollateralEventsQuery,
} = queryFactory({
  queryKey: ({ blockchainId, userAddress, contractAddress }: UserLendCollateralEventsParams) =>
    ({ name: 'userLendCollateralEvents', version: 2, blockchainId, userAddress, contractAddress }) as const,
  queryFn: (params: UserLendCollateralEventsQuery, options): Promise<UserCollateralEvents> =>
    fetchWithPendingTxs(
      params,
      txHash =>
        getUserMarketCollateralEvents(params.userAddress, params.blockchainId, params.contractAddress, txHash, options),
      options,
    ),
  category: 'llamalend.user',
  validationSuite: userCollateralEventsValidationSuite,
})
