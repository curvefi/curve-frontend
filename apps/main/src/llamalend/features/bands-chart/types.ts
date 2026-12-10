import type { Decimal } from '@primitives/decimal.utils'

export type BandsChartToken = { symbol: string; address: string } | undefined

/**
 * `*Value` fields are denominated in the market borrow token.
 * Collateral values use the band price to convert collateral amount into borrow-token notional.
 * Borrowed amounts are already in the borrow token and are used directly as borrowed values.
 */
export type ChartDataPoint = {
  n: number
  pUpDownMedian: number
  p_up: number
  p_down: number
  bandCollateralAmount?: Decimal
  bandCollateralValue?: Decimal
  bandBorrowedAmount?: Decimal
  bandTotalValue?: Decimal
  userBandCollateralAmount?: Decimal
  userBandCollateralValue?: Decimal
  userBandBorrowedAmount?: Decimal
  userBandTotalValue?: Decimal
  isLiquidationBand: boolean
}

export type BandsChartPalette = {
  marketBandColor: string
  userCollateralShareColor: string
  userBorrowedShareColor: string
  liquidationBandOutlineColor: string
}
