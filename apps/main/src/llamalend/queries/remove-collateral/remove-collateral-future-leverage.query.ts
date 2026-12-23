import { getLoanImplementation } from '@/llamalend/queries/market/market.query-helpers'
import { queryFactory } from '@ui/features/queries/factory'
import { decimal } from '@ui/lib/decimal'
import { getUserCurrentLeverageOptions } from '../user/user-current-leverage.query'
import { type CollateralParams, type CollateralQuery } from '../validation/manage-loan.types'
import { zapV2CollateralValidationSuite } from '../validation/manage-loan.validation'

/**
 * Query to get the user's expected leverage value in a position, after removing userCollateral
 * Note this does not support leverage values for old mint markets (marketId < 6).
 * @deprecated Collateral leverage: collateral ÷ collateral deposited by the user, wrong after soft liquidation. Use `useEquityLeverage`.
 */
export const { useQuery: useRemoveCollateralFutureLeverage } = queryFactory({
  queryKey: ({ chainId, marketId, userAddress, userCollateral }: CollateralParams) =>
    ({ name: 'removeCollateralFutureLeverage', chainId, marketId, userAddress, userCollateral }) as const,
  queryFn: async ({ marketId, userAddress, userCollateral }: CollateralQuery) =>
    decimal(await getLoanImplementation(marketId).removeCollateralFutureLeverage(userCollateral, userAddress)) ?? null,
  category: 'llamalend.removeCollateral',
  validationSuite: zapV2CollateralValidationSuite,
  dependencies: params => [getUserCurrentLeverageOptions(params)],
})
