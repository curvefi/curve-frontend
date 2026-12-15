import { meanBy } from 'lodash'
import type { Theme } from '@mui/material/styles'
import { movingAverage } from '@primitives/array.utils'
import { formatNumber, type NumberFormatOptions } from '@primitives/number.utils'
import { range } from '@primitives/objects.utils'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { TIME_FRAMES } from '@ui/lib/time'

export type ChartLineDashPattern = number[]

export const TIME_OPTIONS = ['15m', '30m', '1h', '4h', '6h', '12h', '1d', '7d', '14d'] as const
export const DEFAULT_TIME_OPTION = '1d' satisfies (typeof TIME_OPTIONS)[number]

const DEFAULT_CHART_SIGNIFICANT_DIGITS = 5
export const CHART_X_AXIS_LABEL_ROTATION = -45
const DEFAULT_CHART_ABBREVIATE_FROM = 10000

export const CHART_LINE_DASH_PATTERNS = {
  /** Matches lightweight-charts LineStyle.Dashed with the default 1px price line width. */
  tight: [2, 2],
  short: [4, 2],
  /** Matches lightweight-charts LineStyle.Dashed with the chart line width assumption of 2px.  */
  regular: [4, 4],
  wide: [8, 8],
} satisfies Record<string, ChartLineDashPattern>

/** Canvas charts can't follow CSS breakpoints, so they take one fixed size for axis and label text. */
export const CHART_FONT_SIZE = SizesAndSpaces.FontSize.xs.desktop

export const CHART_LINE_WIDTHS = { defaultPriceLine: 1, referenceLine: 2 } as const

const getChartColorIndices = (theme: Theme) =>
  range(1, Object.keys(theme.design.Chart.Surfaces).length) as (keyof Theme['design']['Chart']['Surfaces'])[]

export const createChartSeriesColorScale = (theme: Theme) =>
  getChartColorIndices(theme).map(i => theme.design.Chart.Lines[i])

export const createChartSeriesSurfaceColorScale = (theme: Theme) =>
  getChartColorIndices(theme).map(i => theme.design.Chart.Surfaces[i])

export const getChartSignedValueColor = (theme: Theme, value: number | bigint) => {
  const { Negative, Positive } = theme.design.Chart.Candles

  return (typeof value === 'bigint' ? value > 0n : value > 0) ? Positive : Negative
}

/**
 * Formats numeric chart labels with a compact significant-digit default.
 *
 * This is intentionally a thin preset over `formatNumber`: chart axes should use significant digits rather than fixed
 * decimals, abbreviate only from 10k so values like `4013` stay literal, and inherit `formatNumber`'s near-0/near-1
 * protection with the shared significant-digit cap.
 */
export const formatChartAxisNumber = (
  value: number,
  options: Omit<
    Partial<NumberFormatOptions>,
    'abbreviate' | 'formatter' | 'maximumSignificantDigits' | 'minimumSignificantDigits'
  > & {
    /**
     * Chart labels need compact, comparable values. Significant digits keep labels like `4013` readable while preserving
     * small price moves better than a fixed decimal count.
     */
    significantDigits?: number
    /**
     * Axis labels only abbreviate above 10k by default so values like `4013` stay literal instead of becoming `4.013k`.
     * Pass `false` for price ranges or tooltips that should never abbreviate.
     */
    abbreviateFrom?: number | false
  } = {},
) => {
  const {
    significantDigits = DEFAULT_CHART_SIGNIFICANT_DIGITS,
    abbreviateFrom = DEFAULT_CHART_ABBREVIATE_FROM,
    useGrouping = false,
    ...formatOptions
  } = options

  return formatNumber(value, {
    ...formatOptions,
    abbreviate: abbreviateFrom !== false && Math.abs(value) >= abbreviateFrom,
    maximumSignificantDigits: significantDigits,
    useGrouping,
  })
}

export function addMovingAverages<T>(
  data: T[],
  getValue: (item: T) => number,
  getTimestamp: (item: T) => number,
  windowMs = 7 * TIME_FRAMES.DAY_MS,
) {
  if (data.length === 0) return []

  const totalAverage = meanBy(data, getValue)
  const averages = movingAverage(data.map(getValue), data.map(getTimestamp), windowMs)

  return data.map((item, i) => ({ ...item, movingAverage: averages[i], totalAverage }))
}
