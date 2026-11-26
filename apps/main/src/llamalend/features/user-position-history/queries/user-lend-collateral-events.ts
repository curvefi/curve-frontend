import { getUserMarketCollateralEvents, type UserCollateralEvents } from '@curvefi/prices-api/lending'
import type { UserQuery, ContractQuery } from '@evm-ui/queries/query-types'
import type { Address } from '@primitives/address.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { FieldsOf } from '@ui/lib/validation/types'
import { userCollateralEventsValidationSuite } from './validation/user-collateral-events-validation'

type UserLendCollateralEventsQuery = UserQuery & ContractQuery
type UserLendCollateralEventsParams = FieldsOf<UserLendCollateralEventsQuery>

export const {
  useQuery: useUserLendCollateralEventsQuery,
  invalidate: invalidateUserLendCollateralEventsQuery,
  getQueryOptions: getUserLendCollateralEventsOptions,
} = queryFactory({
  queryKey: ({ blockchainId, userAddress, contractAddress }: UserLendCollateralEventsParams) =>
    ({
      name: 'userLendCollateralEvents',
      version: 1,
      blockchainId,
      // the market list gets checksummed addresses and llamalend-api lowercase ones: share one cache entry
      userAddress: userAddress?.toLowerCase() as Address | undefined,
      contractAddress: contractAddress?.toLowerCase() as Address | undefined,
    }) as const,
  queryFn: ({
    blockchainId,
    contractAddress,
    userAddress,
  }: UserLendCollateralEventsQuery): Promise<UserCollateralEvents> =>
    getUserMarketCollateralEvents(userAddress, blockchainId, contractAddress),
  category: 'llamalend.user',
  validationSuite: userCollateralEventsValidationSuite,
})
