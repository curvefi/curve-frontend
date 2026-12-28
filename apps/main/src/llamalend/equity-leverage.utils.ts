import type { UserState } from '@/llamalend/queries/user/user-state.query'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe } from '@primitives/objects.utils'
import {
  decimalDiv,
  decimalEqual,
  decimalGreaterThan,
  decimalMinus,
  decimalMultiply,
  decimalPercent,
  decimalSum,
  ZERO,
} from '@ui/lib/decimal'

/** The collateral at the price plus the tokens converted in soft liquidation, in the borrowed token */
export const getCollateralValue = (
  { collateral, convertedBorrowed }: Pick<UserState, 'collateral' | 'convertedBorrowed'>,
  price: Decimal,
) => decimalSum(decimalMultiply(collateral, price), convertedBorrowed)

/** Debt over the collateral value in percent, or null without a loan: no debt or no collateral value */
export const getLoanToValue = (debt: Decimal, collateralValue: Decimal) =>
  +debt && +collateralValue ? decimalPercent(debt, collateralValue) : null

/** What the position returns if closed now at the price, in the borrowed token */
export const getEquity = (position: UserState, price: Decimal) =>
  decimalMinus(getCollateralValue(position, price), position.debt)

/** Collateral value divided by the equity, or null when the equity is zero. The borrowed tokens in the AMM only count in the equity. */
export const getEquityLeverage = (position: UserState, price: Decimal) => {
  const equity = getEquity(position, price)
  return decimalEqual(equity, ZERO) ? null : decimalDiv(decimalMultiply(position.collateral, price), equity)
}

/** What the collateral and the borrowed tokens earn, and the borrow rewards, as APR in percent. */
export type MarketYields = { collateralYieldApr: Decimal; borrowedYieldApr: Decimal; borrowRewardsApr: Decimal }

/**
 * Carry APR: yearly yield on the equity after borrowing costs, in percent.
 * Null when the equity is zero or when the borrow rate is unknown.
 */
export const getCarryApr = (
  position: UserState,
  price: Decimal,
  borrowApr: Decimal | undefined,
  { collateralYieldApr, borrowedYieldApr, borrowRewardsApr }: MarketYields,
) => {
  const { collateral, convertedBorrowed, debt } = position
  const equity = getEquity(position, price)
  if (borrowApr == null || decimalEqual(equity, ZERO)) return null
  const earned = decimalSum(
    decimalMultiply(collateral, price, collateralYieldApr),
    decimalMultiply(convertedBorrowed, borrowedYieldApr),
  )
  const borrowCost = decimalMultiply(debt, decimalMinus(borrowApr, borrowRewardsApr))
  return decimalDiv(decimalMinus(earned, borrowCost), equity)
}

/** How many times the collateral yield the equity earns. Null when the collateral has no positive yield. */
export const getYieldMultiplier = (carryApr: Decimal | null, collateralYieldApr: Decimal) =>
  maybe(carryApr, apr => (decimalGreaterThan(collateralYieldApr, ZERO) ? decimalDiv(apr, collateralYieldApr) : null)) ??
  null
