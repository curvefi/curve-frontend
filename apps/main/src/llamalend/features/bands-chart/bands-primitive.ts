import type { IPrimitivePaneView, ISeriesPrimitive, SeriesAttachedParameter, Time } from 'lightweight-charts'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe, maybes } from '@primitives/objects.utils'
import { decimalSum, ZERO } from '@ui/lib/decimal'
import type { BandsChartPalette, ChartDataPoint } from './types'

/** Share of the pane the widest visible band takes. The candle chart needs at least this much free space on the right. */
export const BANDS_WIDTH_RATIO = 0.2

const MIN_SIZE_PX = 3
const GAP_PX = 1
const OUTLINE_WIDTH_PX = 1

const toNumber = (value: Decimal | undefined) => Number(value ?? ZERO)

export type BandsPrimitive = ISeriesPrimitive<Time> & {
  /** The band drawn at a pane position, in CSS pixels. */
  bandAt: (point: { x: number; y: number }) => ChartDataPoint | undefined
}

/** LLAMMA bands growing from the right edge of the pane, on the price scale of the series they are attached to. */
export const createBandsPrimitive = (
  chartData: ChartDataPoint[],
  {
    marketBandColor,
    userCollateralShareColor,
    userBorrowedShareColor,
    liquidationBandOutlineColor,
  }: Pick<
    BandsChartPalette,
    'marketBandColor' | 'userCollateralShareColor' | 'userBorrowedShareColor' | 'liquidationBandOutlineColor'
  >,
): BandsPrimitive => {
  const bands = chartData.map(point => {
    const { p_up, p_down, bandTotalValue, userBandCollateralValue, userBandBorrowedAmount } = point
    return {
      point,
      // The API's p_up is not always the higher price.
      low: Math.min(p_up, p_down),
      high: Math.max(p_up, p_down),
      total: toNumber(bandTotalValue ?? decimalSum(userBandCollateralValue, userBandBorrowedAmount)),
      userCollateral: toNumber(userBandCollateralValue),
      userBorrowed: toNumber(userBandBorrowedAmount),
    }
  })
  let attached: SeriesAttachedParameter<Time> | undefined

  const paneView: IPrimitivePaneView = {
    zOrder: () => 'normal',
    renderer: () => ({
      draw: target =>
        target.useBitmapCoordinateSpace(({ context, bitmapSize, horizontalPixelRatio, verticalPixelRatio }) => {
          const toY = (price: number) =>
            maybe(attached?.series.priceToCoordinate(price), y => Math.round(y * verticalPixelRatio))
          const visibleBands = bands.flatMap(
            band =>
              maybes([toY(band.high), toY(band.low)], (top, bottom) =>
                bottom >= 0 && top <= bitmapSize.height ? { ...band, top, bottom } : undefined,
              ) ?? [],
          )
          const maxTotal = Math.max(...visibleBands.map(({ total }) => total))
          if (!(maxTotal > 0)) return

          const minWidth = MIN_SIZE_PX * horizontalPixelRatio
          const minHeight = MIN_SIZE_PX * verticalPixelRatio
          const toWidth = (value: number) => Math.round((value / maxTotal) * bitmapSize.width * BANDS_WIDTH_RATIO)

          visibleBands.forEach(({ point, total, userCollateral, userBorrowed, top, bottom }) => {
            // Keep a gap between bands, but never shrink one below the minimum height.
            const gap = Math.min(GAP_PX * verticalPixelRatio, Math.max(0, (bottom - top - minHeight) / 2))
            const height = Math.max(minHeight, bottom - top - gap * 2)
            const bar = (value: number, offset = 0) => {
              const width = Math.max(minWidth, toWidth(value))
              return [bitmapSize.width - toWidth(offset) - width, top + gap, width, height] as const
            }
            const fill = (color: string, value: number, offset?: number) => {
              if (value <= 0) return
              context.fillStyle = color
              context.fillRect(...bar(value, offset))
            }
            fill(marketBandColor, total)
            fill(userCollateralShareColor, userCollateral)
            fill(userBorrowedShareColor, userBorrowed, userCollateral)
            if (point.isLiquidationBand && total > 0) {
              context.strokeStyle = liquidationBandOutlineColor
              context.lineWidth = OUTLINE_WIDTH_PX * verticalPixelRatio
              context.strokeRect(...bar(total))
            }
          })
        }),
    }),
  }
  const paneViews = [paneView]

  return {
    attached: param => {
      attached = param
      param.requestUpdate() // Attaching alone does not repaint the chart.
    },
    detached: () => {
      attached = undefined
    },
    paneViews: () => paneViews,
    bandAt: ({ x, y }) => {
      if (!attached) return
      const paneWidth = attached.chart.timeScale().width()
      if (x > paneWidth || x < paneWidth * (1 - BANDS_WIDTH_RATIO)) return
      return maybe(
        attached.series.coordinateToPrice(y),
        price => bands.find(({ low, high }) => price >= low && price <= high)?.point,
      )
    },
  }
}
