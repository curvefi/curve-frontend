import { getUserMarketCollateralEvents, type UserCollateralEvents } from '@curvefi/prices-api/crvusd'
import type { UserContractParams, UserContractQuery } from '@evm-ui/queries/query-types'
import type { Address } from '@primitives/address.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { userCollateralEventsValidationSuite } from './validation/user-collateral-events-validation'

export const {
  useQuery: useUserCrvUsdCollateralEventsQuery,
  invalidate: invalidateUserCrvUsdCollateralEventsQuery,
  getQueryOptions: getUserCrvUsdCollateralEventsOptions,
} = queryFactory({
  queryKey: ({ blockchainId, userAddress, contractAddress }: UserContractParams) =>
    ({
      name: 'userCrvUsdCollateralEvents',
      version: 1,
      blockchainId,
      // the market list gets checksummed addresses and llamalend-api lowercase ones: share one cache entry
      userAddress: userAddress?.toLowerCase() as Address | undefined,
      contractAddress: contractAddress?.toLowerCase() as Address | undefined,
    }) as const,
  queryFn: ({ blockchainId, contractAddress, userAddress }: UserContractQuery): Promise<UserCollateralEvents> =>
    getUserMarketCollateralEvents(userAddress, blockchainId, contractAddress),
  category: 'llamalend.user',
  validationSuite: userCollateralEventsValidationSuite,
})
