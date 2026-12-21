import { getMarket, hasZapV2, isMintMarket } from '@/llamalend/llama.utils'
import { MarketTemplate } from '@/llamalend/llamalend.types'
import type { BorrowMoreQuery } from '@/llamalend/queries/validation/borrow-more.validation'
import { parseMutationRoute } from '@evm-ui/queries/router-api/utils'
import { maybe, type Nullish } from '@primitives/objects.utils'

/**
 * Determines the appropriate borrow more implementation based on market capabilities.
 */
export function getBorrowMoreImplementation(marketId: string | MarketTemplate, leverageEnabled: boolean | Nullish) {
  const market = getMarket(marketId)
  /**
   * leverageEnabled reflects the position's history, so it can be true for soft-liquidated positions in legacy markets
   * without ZapV2. Keep unleveraged borrow more available unless the market actually supports ZapV2.
   */
  return !!leverageEnabled && hasZapV2(market)
    ? (['zapV2', market.leverageZapV2] as const)
    : (['unleveraged', isMintMarket(market) ? market : market.loan] as const)
}

/**
 * Determines the borrow more implementation and constructs its argument tuple.
 * For unleveraged borrow more, returns `[type, impl, [userCollateral, debt]]`.
 * For leveraged borrow more, returns `[type, impl, [{ userCollateral, userBorrowed, debt, ...route }]]`.
 */
export function getBorrowMoreImplementationArgs(
  marketId: string | MarketTemplate,
  {
    userCollateral,
    userBorrowed,
    debt,
    leverageEnabled,
    routeId,
    slippage,
  }: Pick<BorrowMoreQuery, 'userCollateral' | 'userBorrowed' | 'debt' | 'routeId' | 'slippage'> & {
    leverageEnabled?: boolean | null
  },
) {
  const market = getMarket(marketId)
  const [type, impl] = getBorrowMoreImplementation(market, leverageEnabled)
  if (type === 'unleveraged') {
    return [type, impl, [userCollateral, debt]] as const
  }
  if (type === 'zapV2') {
    const routeArgs = {
      userCollateral,
      userBorrowed,
      dDebt: debt,
      debt,
      ...parseMutationRoute(market, { routeId, slippage, isRepay: false }),
    }
    return [type, impl, [routeArgs]] as const
  }
  throw new Error('Unknown borrow more implementation')
}

/**
 * Checks whether we should use the leverage methods to borrow more for a given market,
 * based on the implementation available and whether leverage is enabled.
 * This is used to determine if leverage queries should be enabled and whether to show that information in the UI.
 */
export const isLeveragedBorrowMore = <TMarket extends string | MarketTemplate | Nullish>(
  marketId: TMarket,
  leverageEnabled: boolean | Nullish,
) => maybe(marketId, marketId => getBorrowMoreImplementation(marketId, leverageEnabled)[0] === 'zapV2')
