import { isAddressEqual } from 'viem'
import { getEquity } from '@/llamalend/equity-leverage.utils'
import {
  type ApiCollateralEvent,
  getOpenPositionEvents,
} from '@/llamalend/features/user-position-history/collateral-events.utils'
import type { UserState } from '@/llamalend/queries/user/user-state.query'
import type { UserCollateralEvents } from '@curvefi/prices-api/lending'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe, maybes, type Nullish } from '@primitives/objects.utils'
import {
  decimal,
  decimalDiv,
  decimalGreaterThan,
  decimalMinus,
  decimalMultiply,
  decimalNegate,
  decimalPercent,
  decimalSum,
  ZERO,
} from '@ui/lib/decimal'

/** The user's own capital in the open position, in one token. */
type Capital = {
  /** Value moved from the user's wallet into the position, negative once they withdrew more than they put in, e.g. after taking profit */
  netInvested: Decimal
  /**
   * Borrowed tokens sent to the wallet, minus the ones repaid from it.
   * Negative when the wallet repaid more than it received, e.g. a zap-opened loan repaid with wallet funds.
   */
  walletBorrowed: Decimal
}

/**
 * Own capital of the open position in the debt token, and in the collateral token at each event's market price.
 * `marketPrice` is the current market price (debt token per collateral token) the PNL values the position at.
 */
export type PositionCapital = { debt: Capital; collateral: Capital; marketPrice: Decimal } | null

/** PNL and ROI (%) in one token. ROI divides the PNL by own capital: netInvested + max(walletBorrowed, 0) */
type PnlAndRoi = { pnl: Decimal; roi: Decimal | null }

/** PNL and ROI (%) of the open position, in the debt token and in the collateral token */
export type PositionPnlAndRoi = { debt: PnlAndRoi; collateral: PnlAndRoi }

/**
 * What one event did to the user's own capital, in the debt token at the event's market price.
 * `flow`: value the wallet put into the position, negative when the position paid the wallet.
 * `walletBorrowed`: borrowed tokens the event sent to the wallet, negative for repays from it.
 */
type EventFlow = { flow: Decimal; walletBorrowed: Decimal }

type PricedEvent = ApiCollateralEvent & { marketPrice: Decimal }

const toDecimal = (value: number | Nullish) => decimal(value) ?? ZERO

/**
 * Collateral USD price over borrowed USD price. A price of 0 counts as missing, for both tokens:
 * the market price divides by the borrowed price, and the collateral PNL divides by the market price.
 */
const toMarketPrice = (collateralUsd: number | Nullish, borrowedUsd: number | Nullish) =>
  maybes([decimal(collateralUsd || null), decimal(borrowedUsd || null)], decimalDiv)

/** For events whose borrowed tokens never reach the wallet (zaps, liquidations): only the flow counts */
const ownFlow = (flow: Decimal): EventFlow => ({ flow, walletBorrowed: ZERO })

/** The user closes the position through a liquidation of their own loan: the wallet pays the debt the AMM crvUSD does not cover and gets the collateral back */
const closePositionFlow = ({ liquidation, user, marketPrice }: PricedEvent) =>
  liquidation && isAddressEqual(liquidation.liquidator, user)
    ? ownFlow(
        decimalMinus(
          toDecimal(liquidation.debt),
          toDecimal(liquidation.stablecoinReceived),
          decimalMultiply(toDecimal(liquidation.collateralReceived), marketPrice),
        ),
      )
    : undefined

const liquidationFlow = ({ liquidation }: PricedEvent) => maybe(liquidation, () => ownFlow(ZERO))

const zapDepositFlow = ({ leverage, marketPrice }: PricedEvent) =>
  leverage?.eventType === 'Deposit'
    ? ownFlow(
        decimalSum(decimalMultiply(toDecimal(leverage.userCollateral), marketPrice), toDecimal(leverage.userBorrowed)),
      )
    : undefined

const zapRepayFlow = ({ leverage, marketPrice, loanChange }: PricedEvent): EventFlow | undefined =>
  leverage?.eventType === 'Repay'
    ? {
        flow: decimalMinus(
          decimalMultiply(toDecimal(leverage.userCollateral), marketPrice),
          toDecimal(loanChange),
          toDecimal(leverage.borrowedFromStateCollateral),
          toDecimal(leverage.borrowedFromUserCollateral),
        ),
        // Borrowed tokens the wallet paid into the zap repay, like an unleveraged repay from the wallet
        walletBorrowed: decimalNegate(toDecimal(leverage.userBorrowed)),
      }
    : undefined

const unleveragedFlow = ({ collateralChange, loanChange, marketPrice }: PricedEvent): EventFlow => ({
  flow: decimalMinus(decimalMultiply(toDecimal(collateralChange), marketPrice), toDecimal(loanChange)),
  walletBorrowed: toDecimal(loanChange),
})

/**
 * Rules in order, the first match wins:
 * - closing the position is also a liquidation, so it is checked first
 * - zap events also carry collateral and loan changes that include the swapped amounts, so they read the zap fields instead
 * - anything else is an unleveraged deposit, withdrawal, borrow or repay
 * Only unleveraged events send borrowed tokens to the wallet: a zap borrow buys collateral and a liquidation repays debt.
 */
const getEventFlow = (event: PricedEvent): EventFlow =>
  closePositionFlow(event) ??
  liquidationFlow(event) ??
  zapDepositFlow(event) ??
  zapRepayFlow(event) ??
  unleveragedFlow(event)

/**
 * Folds the collateral events of the open position into its own capital, each event at its market price.
 * Null when the open position has no events, or when an event's or the current market price is missing.
 */
export const toPositionCapital = ({
  events,
  currentCollateralPrice,
  currentBorrowedPrice,
}: { events: ApiCollateralEvent[] } & Pick<
  UserCollateralEvents,
  'currentCollateralPrice' | 'currentBorrowedPrice'
>): PositionCapital => {
  const openEvents = getOpenPositionEvents(events)
  if (!openEvents.length) return null
  const eventFlows = openEvents.map(event =>
    maybe(toMarketPrice(event.collateralPriceUsd, event.borrowedPriceUsd), marketPrice => ({
      marketPrice,
      ...getEventFlow({ ...event, marketPrice }),
    })),
  )
  return (
    maybes(
      [toMarketPrice(currentCollateralPrice?.usdPrice, currentBorrowedPrice?.usdPrice), ...eventFlows],
      (currentMarketPrice, ...flows) => {
        const sum = (toValue: (flow: (typeof flows)[number]) => Decimal) => decimalSum(...flows.map(toValue))
        return {
          debt: { netInvested: sum(({ flow }) => flow), walletBorrowed: sum(({ walletBorrowed }) => walletBorrowed) },
          collateral: {
            netInvested: sum(({ flow, marketPrice }) => decimalDiv(flow, marketPrice)),
            walletBorrowed: sum(({ walletBorrowed, marketPrice }) => decimalDiv(walletBorrowed, marketPrice)),
          },
          marketPrice: currentMarketPrice,
        }
      },
    ) ?? null
  )
}

const getPnlAndRoi = (equity: Decimal, { netInvested, walletBorrowed }: Capital): PnlAndRoi => {
  const pnl = decimalMinus(equity, netInvested)
  const totalCapital = decimalSum(netInvested, decimalGreaterThan(walletBorrowed, ZERO) ? walletBorrowed : ZERO)
  return { pnl, roi: decimalGreaterThan(totalCapital, ZERO) ? decimalPercent(pnl, totalCapital) : null }
}

/** PNL and ROI of the open position at the market price, from its own capital. Null without capital. */
export const getPositionPnlAndRoi = (position: UserState, capital: PositionCapital): PositionPnlAndRoi | null =>
  maybe(capital, ({ debt, collateral, marketPrice }) => {
    const equity = getEquity(position, marketPrice)
    return { debt: getPnlAndRoi(equity, debt), collateral: getPnlAndRoi(decimalDiv(equity, marketPrice), collateral) }
  }) ?? null
