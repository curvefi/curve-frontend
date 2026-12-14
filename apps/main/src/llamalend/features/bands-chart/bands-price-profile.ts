import type { PriceProfileBar } from '@ui/features/candle-chart/custom-series/priceProfileSeries'
import type { BandsChartPalette, ChartDataPoint } from './types'

/** One bar per band, with the user's collateral and borrowed shares over the market's total. */
export const toPriceProfile = (chartData: ChartDataPoint[], palette: BandsChartPalette): PriceProfileBar[] =>
  chartData.map(
    ({ n, p_up, p_down, bandTotalValue, userBandCollateralValue, userBandBorrowedAmount, isLiquidationBand }) => {
      const userCollateral = Number(userBandCollateralValue ?? 0)
      const userTotal = userCollateral + Number(userBandBorrowedAmount ?? 0)
      return {
        id: `${n}`,
        // The higher band price is not always p_up.
        low: Math.min(p_up, p_down),
        high: Math.max(p_up, p_down),
        layers: [
          { start: 0, end: Number(bandTotalValue ?? userTotal), color: palette.marketBandColor },
          { start: 0, end: userCollateral, color: palette.userCollateralShareColor },
          { start: userCollateral, end: userTotal, color: palette.userBorrowedShareColor },
        ],
        ...(isLiquidationBand && { outlineColor: palette.liquidationBandOutlineColor }),
      }
    },
  )
