import type { OhlcData, UTCTimestamp } from 'lightweight-charts'
import { sortBy } from 'lodash'
import { formatNumber } from '@primitives/number.utils'
import { maybe, notFalsy } from '@primitives/objects.utils'
import { toLocalTimestampSeconds } from '@primitives/timestamp.utils'
import { t } from '@ui/lib/i18n'
import type { LpPriceOhlcDataFormatted, OraclePriceData } from './types'

type OhlcPoint = {
  time: number
  open?: number | null
  close?: number | null
  high?: number | null
  low?: number | null
}

type CompleteOhlcPoint = OhlcData<number>

type NullableOraclePoint = { time: number; oraclePrice?: number | null }

const hasCompleteOhlcValues = (data: OhlcPoint): data is CompleteOhlcPoint =>
  data.close != null && data.high != null && data.low != null && data.open != null

export const formatCandleOhlcData = (data: OhlcPoint[]): LpPriceOhlcDataFormatted[] =>
  data
    .filter(hasCompleteOhlcValues)
    .map(({ time, ...ohlc }) => ({ time: toLocalTimestampSeconds(time) as UTCTimestamp, ...ohlc }))

export const formatOraclePriceData = (data: NullableOraclePoint[]): OraclePriceData[] =>
  data.flatMap(({ time, oraclePrice }) =>
    notFalsy(oraclePrice != null && { time: toLocalTimestampSeconds(time) as UTCTimestamp, value: oraclePrice }),
  )

export const applyLatestOraclePrice = (data: OraclePriceData[], oraclePrice: number | undefined) => {
  const lastItem = data.at(-1)

  return oraclePrice == null || !lastItem || lastItem.value === oraclePrice
    ? data
    : [...data.slice(0, -1), { ...lastItem, value: oraclePrice }]
}

// Historical pages are fetched newest first, then older pages are appended.
// Chart series data must be oldest-to-newest, so reverse page chunks before flattening.
export const flattenOhlcPagesChronologically = <TPage, TItem>(
  pages: TPage[] | undefined,
  selectItems: (page: TPage) => TItem[],
) => maybe(pages, pages => pages.toReversed().flatMap(selectItems))

const clampPercentile = (value: number, fallback: number) =>
  Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback
const getPercentileIndex = (length: number, percentile: number) =>
  Math.max(0, Math.min(length - 1, Math.floor(length * percentile)))

/**
 * Calculates a robust non-negative price range for chart auto-scaling.
 *
 * Percentile clipping keeps old anomalous candles from flattening the chart.
 * Recent prices bypass the percentile window so current price action remains visible.
 *
 * @returns Object with minValue and maxValue, or null if no price data is available.
 * @example
 * const prices = [100, 101, 102, 1000, 103]
 * const recentPrices = [103]
 * const range = calculateRobustPriceRange(prices, recentPrices) // clips the 1000 outlier
 */
export function calculateRobustPriceRange(
  prices: number[],
  recentPrices: number[] = [],
  lowerPercentile = 0.02,
  upperPercentile = 0.98,
  padding = 0.05,
): { minValue: number; maxValue: number } | null {
  const sortedPrices = sortBy(prices, price => price)

  if (sortedPrices.length === 0) {
    // Let the chart fall back to its native autoscale rather than guessing a default price.
    return null
  }

  const lowerBound = clampPercentile(lowerPercentile, 0)
  const upperBound = clampPercentile(upperPercentile, 1)
  const lowerIndex = getPercentileIndex(sortedPrices.length, Math.min(lowerBound, upperBound))
  const upperIndex = getPercentileIndex(sortedPrices.length, Math.max(lowerBound, upperBound))

  let minValue = sortedPrices[lowerIndex]
  let maxValue = sortedPrices[upperIndex]

  if (recentPrices.length > 0) {
    const recentMin = Math.min(...recentPrices)
    const recentMax = Math.max(...recentPrices)
    minValue = Math.min(minValue, recentMin)
    maxValue = Math.max(maxValue, recentMax)
  }

  const range = maxValue - minValue
  const paddingAmount = range * (Number.isFinite(padding) && padding > 0 ? padding : 0)

  return {
    // Price charts should not show negative space introduced only by padding.
    minValue: Math.max(0, minValue - paddingAmount),
    maxValue: maxValue + paddingAmount,
  }
}

const ABBREVIATION_CUTOFF = 10000 // Values above this are abbreviated (e.g., 15k)
const ABBREVIATION_DECIMALS = 2 // Decimals to show when abbreviating (e.g., 15.23k)
const MAX_PRICE_DECIMALS = 4
const MAX_SUB_UNIT_PRICE_DECIMALS = 8

/**
 * Formats a non-negative price value for the chart's price axis with ~4 significant digits.
 *
 * Precision is determined by the smaller of the value's magnitude or the delta (price range),
 * ensuring meaningful precision for both large price swings and tight ranges (e.g., stablecoin pegs).
 *
 * @param x - The price value to format
 * @param delta - The price range (max - min) visible on the chart, used to determine precision
 * @returns Formatted price string
 *
 * @example
 * // Based on value magnitude (when delta is large):
 * priceFormatter(1234.5, 1000)    // "1235"    (1000+ → 0 decimals)
 * priceFormatter(123.456, 100)    // "123.5"   (100-999 → 1 decimal)
 * priceFormatter(1.23456, 1)      // "1.235"   (1-9 → 3 decimals)
 *
 * // Based on delta (when delta is small relative to value):
 * priceFormatter(1.000234, 0.001) // "1.0002"  (delta determines precision)
 * priceFormatter(15000.5, 10000)  // "15k"     (abbreviated when > 10,000)
 */
export const priceFormatter = (x: number, delta: number) => {
  if (!Number.isFinite(x) || x < 0) {
    return ''
  }

  if (x > ABBREVIATION_CUTOFF) {
    return formatNumber(x, { decimals: ABBREVIATION_DECIMALS, abbreviate: true, useGrouping: false })
  }

  const valueMagnitude = Math.floor(Math.log10(Math.abs(x)))
  const deltaMagnitude = delta > 0 ? Math.floor(Math.log10(delta)) : valueMagnitude
  // Let a tight visible range drive precision, while allowing extra decimals for sub-unit assets.
  const magnitude = deltaMagnitude < valueMagnitude - 1 ? deltaMagnitude : valueMagnitude
  const maxDecimals = x < 1 ? MAX_SUB_UNIT_PRICE_DECIMALS : MAX_PRICE_DECIMALS
  const decimals = Math.min(maxDecimals, Math.max(0, 3 - magnitude))

  return x.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: decimals, useGrouping: false })
}

/** The library's default. Wider ranges don't need finer steps. */
const DEFAULT_MIN_MOVE_DECIMALS = 2

/**
 * Smallest step between price axis labels and gridlines.
 * The library default of 0.01 leaves tight ranges without any, so allow at least a hundred steps within the range.
 * Never finer than the decimals `priceFormatter` shows, which would repeat labels.
 */
export const priceMinMove = (maxPrice: number, delta: number) => {
  const maxDecimals = maxPrice < 1 ? MAX_SUB_UNIT_PRICE_DECIMALS : MAX_PRICE_DECIMALS
  const decimals = delta > 0 ? 2 - Math.floor(Math.log10(delta)) : DEFAULT_MIN_MOVE_DECIMALS
  return 10 ** -Math.min(maxDecimals, Math.max(DEFAULT_MIN_MOVE_DECIMALS, decimals))
}

/** The format of the chart's price axis. */
export function getPriceFormat(ohlcData: LpPriceOhlcDataFormatted[] | undefined) {
  // Ignore the same anomalous candles as the price scale does, or one of them decides the precision for the rest.
  const range = calculateRobustPriceRange(ohlcData?.flatMap(({ low, high }) => [low, high]) ?? [], [], 0.02, 0.98, 0)
  const { minValue, maxValue } = range ?? { minValue: 0, maxValue: 1 }
  const delta = maxValue - minValue

  return {
    type: 'custom' as const,
    formatter: (price: number) => priceFormatter(price, delta),
    minMove: priceMinMove(maxValue, delta),
  }
}

export const getCandleValues = (
  { open, high, low, close }: LpPriceOhlcDataFormatted,
  formatPrice: (price: number) => string,
) => [
  { label: t`Open`, value: formatPrice(open) },
  { label: t`High`, value: formatPrice(high) },
  { label: t`Low`, value: formatPrice(low) },
  { label: t`Close`, value: formatPrice(close) },
]
