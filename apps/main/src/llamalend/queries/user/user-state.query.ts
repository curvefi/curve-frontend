import { getUserPositionImplementation } from '@/llamalend/queries/market/market.query-helpers'
import type { UserMarketParams, UserMarketQuery } from '@evm-ui/queries/query-types'
import { userMarketValidationSuite } from '@evm-ui/queries/validation/user-market-validation'
import type { Decimal } from '@primitives/decimal.utils'
import { queryFactory } from '@ui/features/queries/factory'
import type { QueryData } from '@ui/features/queries/util'

export const {
  useQuery: useUserState,
  getQueryData: getUserState,
  setQueryData: setUserState,
  getQueryOptions: getUserStateOptions,
} = queryFactory({
  queryKey: ({ chainId, marketId, userAddress }: UserMarketParams) =>
    ({ name: 'userState', version: 1, chainId, marketId, userAddress }) as const,
  queryFn: async ({ marketId, userAddress }: UserMarketQuery) => {
    const userState = await getUserPositionImplementation(marketId).userState(userAddress)
    return {
      /** The amount of collateral tokens the user's put in his loan */
      collateral: userState.collateral as Decimal,
      /**
       * The borrowed tokens in the AMM, converted from the collateral during soft liquidation.
       * You can borrow 100 crvUSD with $1000 worth of ETH collateral,
       * and if you enter soft liquidation you can end up with 1100
       * in crvUSD even though your debt is still 100.
       */
      convertedBorrowed: ('N' in userState ? userState.borrowed : userState.stablecoin) as Decimal,
      /**
       * The amount of crvUSD borrowed with the collateral.
       * This does not include the crvUSD in the AMM that
       * got there because of soft liquidations and such.
       */
      debt: userState.debt as Decimal,
    }
  },
  category: 'llamalend.userState',
  validationSuite: userMarketValidationSuite,
})

export type UserState = QueryData<typeof useUserState>
