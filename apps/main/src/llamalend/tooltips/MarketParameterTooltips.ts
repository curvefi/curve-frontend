import { t } from '@ui/lib/i18n'

/** One-line definitions of the market parameters, shown as tooltip titles in the market details */
export const MARKET_PARAMETER_DESCRIPTION = {
  ammFee: t`Fee on each conversion in soft liquidation.`,
  /** Lend v2 markets take their admin fee from the interest, the other markets from the AMM fees */
  interestAdminFee: t`Share of interest that goes to the fee receiver instead of lenders.`,
  ammAdminFee: t`Share of the AMM swap fees that goes to the fee receiver.`,
  bandWidthFactor: t`Sets how wide each band is: each band spans about 1 ÷ band width factor of the price. At 100, each band is about 1% wide.`,
  loanDiscount: t`Haircut on collateral value when the liquidation range is set. A higher loan discount lowers Max LTV. Liquidations use the smaller liquidation discount instead, so a new loan starts with at least about the gap between the two as its liquidation buffer.`,
  liquidationDiscount: t`Haircut on collateral value in the liquidation buffer. It is the liquidator's margin.`,
  pricePerShare: t`Borrow token one vault share is worth. It grows as interest accrues.`,
  borrowCap: t`Most that can be borrowed from this market in total.`,
  monetaryPolicy: t`Contract that sets Borrow APR from utilization (lend) or the crvUSD price (mint).`,
  oraclePrice: t`Collateral price the market uses for health, LTV and equity. The market's oracle contract computes it, usually from moving-average prices of Curve pools, so it trails sudden market moves and resists manipulation.`,
}
