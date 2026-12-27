import { getUserMarketCollateralEvents, type UserCollateralEvents } from '@curvefi/prices-api/crvusd'
import type { UserContractParams, UserContractQuery } from '@evm-ui/queries/query-types'
import { queryFactory } from '@ui/features/queries/factory'
import { fetchWithPendingTxs } from './pending-txs'
import { userCollateralEventsValidationSuite } from './validation/user-collateral-events-validation'

export const {
  useQuery: useUserCrvUsdCollateralEventsQuery,
  invalidate: invalidateUserCrvUsdCollateralEventsQuery,
  getQueryOptions: getUserCrvUsdCollateralEventsOptions,
  reset: resetUserCrvUsdCollateralEventsQuery,
} = queryFactory({
  queryKey: ({ blockchainId, userAddress, contractAddress }: UserContractParams) =>
    ({ name: 'userCrvUsdCollateralEvents', version: 2, blockchainId, userAddress, contractAddress }) as const,
  queryFn: (params: UserContractQuery, options): Promise<UserCollateralEvents> =>
    fetchWithPendingTxs(
      params,
      txHash =>
        getUserMarketCollateralEvents(params.userAddress, params.blockchainId, params.contractAddress, txHash, options),
      options,
    ),
  category: 'llamalend.user',
  validationSuite: userCollateralEventsValidationSuite,
})
