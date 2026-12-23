import { getUserPositionImplementation } from '@/llamalend/queries/market/market.query-helpers'
import { zapV2UserMarketValidationSuite } from '@/llamalend/queries/validation/manage-loan.validation'
import type { UserMarketParams, UserMarketQuery } from '@evm-ui/queries/query-types'
import { queryFactory } from '@ui/features/queries/factory'
import { decimal } from '@ui/lib/decimal'

/**
 * Query to get the user's current leverage value in a market.
 * Note this does not support leverage values for old mint markets (marketId < 6).
 * @deprecated Collateral leverage: collateral ÷ collateral deposited by the user, wrong after soft liquidation. Use `useEquityLeverage`.
 */
export const {
  useQuery: useUserCurrentLeverage,
  getQueryOptions: getUserCurrentLeverageOptions,
  reset: resetUserCurrentLeverage,
} = queryFactory({
  queryKey: ({ chainId, userAddress, marketId }: UserMarketParams) =>
    ({ name: 'currentLeverage', chainId, marketId, userAddress }) as const,
  queryFn: async ({ marketId, userAddress }: UserMarketQuery) =>
    decimal(await getUserPositionImplementation(marketId).currentLeverage(userAddress)) ?? '0', // return 0 when there is no loan, as usually done by llamalend.js
  category: 'llamalend.user',
  validationSuite: zapV2UserMarketValidationSuite,
})
