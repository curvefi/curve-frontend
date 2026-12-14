import {
  customSeriesDefaultOptions,
  type CustomData,
  type CustomSeriesOptions,
  type CustomSeriesWhitespaceData,
  type ICustomSeriesPaneView,
  type PriceToCoordinateConverter,
  type Time,
} from 'lightweight-charts'
import { notFalsy } from '@primitives/objects.utils'

/** Share of the pane the widest visible bar takes. */
export const PRICE_PROFILE_WIDTH_RATIO = 0.2

const MIN_SIZE_PX = 3
const GAP_PX = 1
const OUTLINE_WIDTH_PX = 1

export type PriceProfileBar = {
  id: string
  low: number
  high: number
  /** Stretches of the bar, measured from the right edge of the pane. Later layers are painted over earlier ones. */
  layers: { start: number; end: number; color: string }[]
  outlineColor?: string
}

/** The price the chart needs to place the series on its price scale. It is not drawn. */
export type PriceProfilePoint = CustomData<Time> & { value: number }

export type PriceProfileSeriesOptions = CustomSeriesOptions & { bars: PriceProfileBar[] }

/** Sizes the visible bars relative to the widest one. */
export const layoutPriceProfile = (
  bars: PriceProfileBar[],
  pane: { width: number; height: number },
  toY: PriceToCoordinateConverter,
) => {
  const visibleBars = notFalsy(
    ...bars.map(({ low, high, layers, outlineColor }) => {
      const top = toY(high)
      const bottom = toY(low)
      const total = Math.max(...layers.map(({ end }) => end))
      if (top == null || bottom == null || bottom < 0 || top > pane.height || total <= 0) return

      // Keep a gap between bars, but never shrink one below the minimum height.
      const gap = Math.min(GAP_PX, Math.max(0, (bottom - top - MIN_SIZE_PX) / 2))
      return { layers, outlineColor, total, y: top + gap, height: Math.max(MIN_SIZE_PX, bottom - top - gap * 2) }
    }),
  )
  const scale = (pane.width * PRICE_PROFILE_WIDTH_RATIO) / Math.max(...visibleBars.map(({ total }) => total))

  return visibleBars.map(({ layers, outlineColor, total, y, height }) => {
    const toRect = (start: number, end: number) => {
      const width = Math.max(MIN_SIZE_PX, (end - start) * scale)
      return { x: pane.width - start * scale - width, y, width, height }
    }
    return {
      layers: layers
        .filter(({ start, end }) => end > start)
        .map(({ start, end, color }) => ({ ...toRect(start, end), color })),
      outline: outlineColor && { ...toRect(0, total), color: outlineColor },
    }
  })
}

/** Horizontal bars growing from the right edge of the pane, each covering a price range. */
export const createPriceProfileSeries = (): ICustomSeriesPaneView<
  Time,
  PriceProfilePoint,
  PriceProfileSeriesOptions
> => {
  let bars: PriceProfileBar[] = []

  return {
    renderer: () => ({
      draw: (target, toY) =>
        target.useMediaCoordinateSpace(({ context, mediaSize }) => {
          const profile = layoutPriceProfile(bars, mediaSize, toY)
          profile.forEach(({ layers }) =>
            layers.forEach(({ x, y, width, height, color }) => {
              context.fillStyle = color
              context.fillRect(x, y, width, height)
            }),
          )
          // Bars at the minimum height overlap their neighbors, which would cover the outlines
          profile.forEach(({ outline }) => {
            if (!outline) return
            context.strokeStyle = outline.color
            context.lineWidth = OUTLINE_WIDTH_PX
            context.strokeRect(outline.x, outline.y, outline.width, outline.height)
          })
        }),
    }),
    update: (_data, options) => {
      bars = options.bars
    },
    priceValueBuilder: ({ value }) => [value],
    isWhitespace: (data): data is CustomSeriesWhitespaceData<Time> => !('value' in data),
    defaultOptions: () => ({ ...customSeriesDefaultOptions, lastValueVisible: false, priceLineVisible: false, bars }),
  }
}
