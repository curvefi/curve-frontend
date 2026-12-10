import type {
  AutoscaleInfo,
  IChartApi,
  Time,
  ISeriesApi,
  LineWidth,
  IPriceLine,
  CustomSeriesWhitespaceData,
  MouseEventParams,
  SeriesPartialOptions,
} from 'lightweight-charts'
import { createChart, ColorType, LineStyle, CandlestickSeries, LineSeries } from 'lightweight-charts'
import { sortBy } from 'lodash'
import { useEffect, useRef, type RefObject } from 'react'
import { Box } from '@mui/material'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes, notFalsy } from '@primitives/objects.utils'
import { CHART_LINE_WIDTHS } from '@ui/features/charts/chart.utils'
import { useLatestValueRef } from '@ui/hooks/useLatestValueRef'
import { createLiquidationRangeSeries } from './custom-series/liquidationRangeSeries'
import type { LiquidationRangePoint, LiquidationRangeSeriesOptions } from './custom-series/liquidationRangeSeries'
import { createPriceProfileSeries, PRICE_PROFILE_WIDTH_RATIO } from './custom-series/priceProfileSeries'
import type { PriceProfileBar, PriceProfilePoint, PriceProfileSeriesOptions } from './custom-series/priceProfileSeries'
import { useCandleTimeScaleSubscriptions } from './hooks/useCandleTimeScaleSubscriptions'
import type { ChartColors } from './hooks/useChartPalette'
import { useChartRightOffset } from './hooks/useChartRightOffset'
import { useHistoricalChartPagination } from './hooks/useHistoricalChartPagination'
import type { LpPriceOhlcDataFormatted, OraclePriceData, LiquidationRanges, LlammaLiquididationRange } from './types'
import { calculateRobustPriceRange, priceFormatter } from './utils'

const PRICE_SCALE_MARGINS = { top: 0.1, bottom: 0.1 }
/** Leaves a small gap between the last candle and the widest bar of the price profile. */
const PRICE_PROFILE_OFFSET_RATIO = PRICE_PROFILE_WIDTH_RATIO + 0.03

type RangeValueAccumulator = { upper?: number; lower?: number }

const normalizeLiquidationRangePoints = (range?: LlammaLiquididationRange | null): LiquidationRangePoint[] => {
  if (!range) return []

  const pointMap = new Map<number, RangeValueAccumulator>()

  const assignPoint = (time: number, key: keyof RangeValueAccumulator, value: number) => {
    const entry = pointMap.get(time) ?? {}
    entry[key] = value
    pointMap.set(time, entry)
  }

  range.price1?.forEach(({ time, value }) => assignPoint(time, 'upper', value))
  range.price2?.forEach(({ time, value }) => assignPoint(time, 'lower', value))

  const orderedPoints = sortBy(
    notFalsy(
      ...Array.from(
        pointMap,
        ([time, { upper, lower }]) =>
          maybes([upper, lower], (...points) => ({ time, upper: Math.max(...points), lower: Math.min(...points) })) ??
          null,
      ),
    ),
    point => point.time,
  )

  if (!orderedPoints.length) {
    return []
  }

  const fallbackStart = orderedPoints[0].time as Time
  const fallbackEnd = orderedPoints.at(-1)!.time as Time
  const rangeStartTime = range.startTime ?? fallbackStart
  const rangeEndTime = range.endTime ?? fallbackEnd

  return orderedPoints.map(point => ({ ...point, time: point.time as Time, rangeStartTime, rangeEndTime }))
}

function getPriceFormat(ohlcData: LpPriceOhlcDataFormatted[] | undefined) {
  const delta = ohlcData?.length ? Math.max(...ohlcData.map(x => x.high)) - Math.min(...ohlcData.map(x => x.low)) : 1

  return { type: 'custom' as const, formatter: (price: number) => priceFormatter(price, delta) }
}

type LiquidationRangeSeriesApi = ISeriesApi<
  'Custom',
  Time,
  LiquidationRangePoint | CustomSeriesWhitespaceData<Time>,
  LiquidationRangeSeriesOptions
>

type PriceProfileSeriesApi = ISeriesApi<
  'Custom',
  Time,
  PriceProfilePoint | CustomSeriesWhitespaceData<Time>,
  PriceProfileSeriesOptions,
  SeriesPartialOptions<PriceProfileSeriesOptions>
>

const LIQUIDATION_RANGE_LINE_STYLE: LiquidationRangeSeriesOptions['lineStyle'] = LineStyle.Dashed

const getSeriesAppearance = (variant: 'current' | 'new' | 'historical', colors: ChartColors) => {
  if (variant === 'current') {
    return {
      seriesOptions: {
        fillColor: colors.rangeBackground,
        fillOpacity: 1,
        topLineColor: colors.rangeLineTop,
        bottomLineColor: colors.rangeLineBottom,
        lineWidth: 2,
        lineStyle: LIQUIDATION_RANGE_LINE_STYLE,
        showTopLine: false,
        showBottomLine: false,
      },
      priceLineColorTop: colors.rangeLineTop,
      priceLineColorBottom: colors.rangeLineBottom,
    }
  }

  if (variant === 'new') {
    return {
      seriesOptions: {
        fillColor: colors.rangeBackgroundFuture,
        fillOpacity: 1,
        topLineColor: colors.rangeLineFutureTop,
        bottomLineColor: colors.rangeLineFutureBottom,
        lineWidth: 2,
        lineStyle: LIQUIDATION_RANGE_LINE_STYLE,
        showTopLine: false,
        showBottomLine: false,
      },
      priceLineColorTop: colors.rangeLineFutureTop,
      priceLineColorBottom: colors.rangeLineFutureBottom,
    }
  }

  return {
    seriesOptions: {
      fillColor: colors.rangeBackground,
      fillOpacity: 1,
      topLineColor: colors.rangeLineBottom,
      bottomLineColor: colors.rangeLineBottom,
      lineWidth: 2,
      lineStyle: LIQUIDATION_RANGE_LINE_STYLE,
      showTopLine: true,
      showBottomLine: true,
    },
  }
}

export type PriceProfileHover = { id: string; clientX: number; clientY: number }

export type CandleChartProps = {
  /**
   * If the chart is used on a Llamalend market page we hide the candle series label and label line.
   */
  hideCandleSeriesLabel: boolean
  chartHeight: number
  ohlcData: LpPriceOhlcDataFormatted[] | undefined
  oraclePriceData?: OraclePriceData[]
  liquidationRange?: LiquidationRanges
  timeOption: string
  colors: ChartColors
  fetchMoreChartData: () => Promise<unknown>
  oraclePriceVisible?: boolean
  liqRangeCurrentVisible?: boolean
  liqRangeNewVisible?: boolean
  latestOraclePrice?: Decimal
  /** Horizontal bars on the price axis, drawn below the candles and the oracle price. */
  priceProfile?: PriceProfileBar[]
  onPriceProfileHover?: (hover: PriceProfileHover | undefined) => void
}

export const CandleChart = ({
  hideCandleSeriesLabel,
  chartHeight,
  ohlcData,
  oraclePriceData,
  liquidationRange,
  timeOption,
  colors,
  fetchMoreChartData,
  oraclePriceVisible,
  liqRangeCurrentVisible,
  liqRangeNewVisible,
  latestOraclePrice,
  priceProfile,
  onPriceProfileHover,
}: CandleChartProps) => {
  /*
   * lightweight-charts is an imperative canvas charting library: createChart()
   * creates a chart instance, and every series/price line/subscription is a
   * mutable handle owned by that instance. React re-runs this component whenever
   * props or state change, so local variables would be lost between renders and
   * React state would cause render loops for objects React does not render.
   * Refs keep those chart handles stable while effects push new data/options
   * into the existing chart instead of recreating it or talking to stale handles.
   */
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi>(null)

  const newRangeSeriesRef = useRef<LiquidationRangeSeriesApi | null>(null)
  const currentRangeSeriesRef = useRef<LiquidationRangeSeriesApi | null>(null)
  const currentRangePriceLinesRef = useRef<{ top: IPriceLine | null; bottom: IPriceLine | null }>({
    top: null,
    bottom: null,
  })
  const newRangePriceLinesRef = useRef<{ top: IPriceLine | null; bottom: IPriceLine | null }>({
    top: null,
    bottom: null,
  })
  const historicalRangeSeriesRef = useRef<LiquidationRangeSeriesApi[]>([])
  const priceProfileSeriesRef = useRef<PriceProfileSeriesApi | null>(null)
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const oraclePriceSeriesRef = useRef<ISeriesApi<'Line'> | null>(null)
  const ohlcDataRef = useLatestValueRef(ohlcData)

  const hasSeriesData = !!ohlcData?.length || (oraclePriceData?.length ?? 0) > 0

  const { handleVisibleLogicalRangeChange, restoreVisibleRangeAfterDataUpdate } = useHistoricalChartPagination({
    candlestickSeriesRef,
    chartRef,
    fetchMoreChartData,
    ohlcData,
    oraclePriceData,
    oraclePriceSeriesRef,
  })

  // Chart initialization effect - only run once. Keep variables out of the dependencies array.
  useEffect(() => {
    if (!chartContainerRef.current) return

    chartRef.current = createChart(chartContainerRef.current, {
      autoSize: true,
      hoveredSeriesOnTop: false,
      timeScale: { borderVisible: false },
      rightPriceScale: { autoScale: true, alignLabels: true, borderVisible: false, scaleMargins: PRICE_SCALE_MARGINS },
    })
    return () => {
      if (chartRef.current) {
        chartRef.current.remove()
        chartRef.current = null
      }
    }
  }, [])

  // Update chart colors when they change
  useEffect(() => {
    if (!chartRef.current) return

    chartRef.current.applyOptions({
      layout: { background: { type: ColorType.Solid, color: colors.backgroundColor }, textColor: colors.textColor },
      grid: { vertLines: { color: colors.gridLine }, horzLines: { color: colors.gridLine } },
    })
  }, [colors.backgroundColor, colors.textColor, colors.gridLine])

  // Update timeScale visibility when timeOption changes
  useEffect(() => {
    if (!chartRef.current) return

    chartRef.current.applyOptions({ timeScale: { timeVisible: timeOption !== 'day' } })
  }, [timeOption])

  // Update crosshair settings when colors change
  useEffect(() => {
    if (!chartRef.current) return

    chartRef.current.applyOptions({
      crosshair: {
        vertLine: {
          width: 4 as LineWidth,
          color: '#C3BCDB44',
          style: LineStyle.Solid,
          labelBackgroundColor: colors.cursorLabel,
        },
        horzLine: { color: colors.cursorLabel, labelBackgroundColor: colors.cursorLabel, style: LineStyle.Dashed },
      },
    })
  }, [colors.cursorLabel, colors.cursorVertLine])

  // Liquidation range series effect - create/destroy series based on visibility
  useEffect(() => {
    if (!chartRef.current) return

    const configs = [
      { ref: currentRangeSeriesRef, priceLinesRef: currentRangePriceLinesRef, visible: liqRangeCurrentVisible },
      { ref: newRangeSeriesRef, priceLinesRef: newRangePriceLinesRef, visible: liqRangeNewVisible },
    ]

    const removePrimarySeries = () => {
      configs.forEach(({ ref, priceLinesRef }) => {
        if (ref.current) {
          chartRef.current?.removeSeries(ref.current)
          ref.current = null
        }
        priceLinesRef.current = { top: null, bottom: null }
      })
    }

    const removeHistoricalSeries = () => {
      historicalRangeSeriesRef.current.forEach(series => {
        if (series) {
          chartRef.current?.removeSeries(series)
        }
      })
      historicalRangeSeriesRef.current = []
    }

    removePrimarySeries()
    removeHistoricalSeries()

    configs.forEach(({ ref, priceLinesRef, visible }, index) => {
      if (!visible || !chartRef.current) return

      const series = chartRef.current.addCustomSeries(createLiquidationRangeSeries(), {
        lineWidth: 2,
        lineStyle: LineStyle.Solid,
      })

      ref.current = series
      const variant = index === 0 ? 'current' : 'new'
      const appearance = getSeriesAppearance(variant, colors)
      series.applyOptions(appearance.seriesOptions)
      priceLinesRef.current = {
        top: series.createPriceLine({
          price: 0,
          color: appearance.priceLineColorTop,
          lineWidth: 2,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
        }),
        bottom: series.createPriceLine({
          price: 0,
          color: appearance.priceLineColorBottom,
          lineWidth: 2,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
        }),
      }
    })

    // create passive bands for historical ranges if provided
    const historicalRanges = liquidationRange?.historical ?? []
    historicalRanges.forEach(() => {
      if (!chartRef.current) return
      const series = chartRef.current.addCustomSeries(createLiquidationRangeSeries(), {
        lineWidth: 2,
        lineStyle: LineStyle.Solid,
      })
      series.applyOptions(getSeriesAppearance('historical', colors).seriesOptions)
      // eslint-disable-next-line local/no-mutable-array-methods -- Existing violation before creating this rule.
      historicalRangeSeriesRef.current.push(series)
    })

    return () => {
      removePrimarySeries()
      removeHistoricalSeries()
    }
  }, [liqRangeCurrentVisible, liqRangeNewVisible, liquidationRange, colors])

  // OHLC series effect - only create once when chart is ready
  useEffect(() => {
    if (!chartRef.current || candlestickSeriesRef.current) return

    candlestickSeriesRef.current = chartRef.current.addSeries(CandlestickSeries, {
      priceLineStyle: LineStyle.LargeDashed,
      priceLineVisible: !hideCandleSeriesLabel,
      upColor: colors.green,
      downColor: colors.red,
      borderVisible: false,
      wickUpColor: colors.green,
      wickDownColor: colors.red,
      lastValueVisible: !hideCandleSeriesLabel,
      autoscaleInfoProvider: (original: () => { priceRange: { minValue: number; maxValue: number } | null } | null) => {
        const originalRange = original()

        if (!originalRange || !chartRef.current || !candlestickSeriesRef.current) {
          return originalRange
        }

        // Get visible logical range to determine which bars are visible
        const visibleLogicalRange = chartRef.current.timeScale().getVisibleLogicalRange()

        if (!visibleLogicalRange) {
          return originalRange
        }

        // Get the bars that are currently visible
        const barsInfo = candlestickSeriesRef.current.barsInLogicalRange(visibleLogicalRange)

        // Use ref to access latest ohlcData without causing series recreation
        const currentOhlcData = ohlcDataRef.current

        if (!barsInfo || !currentOhlcData || currentOhlcData.length === 0) {
          return originalRange
        }

        // Calculate the slice indices for visible bars
        const startIndex = Math.max(0, Math.floor(barsInfo.barsBefore))
        const endIndex = Math.min(currentOhlcData.length, currentOhlcData.length - Math.floor(barsInfo.barsAfter))

        // Get visible bars
        const visibleBars = currentOhlcData.slice(startIndex, endIndex)

        if (visibleBars.length === 0) {
          return originalRange
        }

        // Collect all price points (high and low) from visible bars
        const allPrices = visibleBars.flatMap(item => [item.high, item.low])

        // Get the latest 5 candles to always include in range (current price action)
        const recentCandleCount = Math.min(5, visibleBars.length)
        const recentCandles = visibleBars.slice(-recentCandleCount)
        const recentPrices = recentCandles.flatMap(item => [item.high, item.low])

        // Calculate robust price range excluding outliers but always including recent prices
        const robustRange = calculateRobustPriceRange(allPrices, recentPrices)

        // If we can't calculate a robust range, fall back to original auto-scaling
        if (!robustRange) {
          return originalRange
        }

        return { priceRange: robustRange }
      },
    })

    return () => {
      candlestickSeriesRef.current = null
    }
  }, [hideCandleSeriesLabel, colors.green, colors.red, ohlcDataRef])

  // Update candlestick colors when theme colors change
  useEffect(() => {
    if (!candlestickSeriesRef.current) return

    candlestickSeriesRef.current.applyOptions({
      upColor: colors.green,
      downColor: colors.red,
      wickUpColor: colors.green,
      wickDownColor: colors.red,
    })
  }, [colors.green, colors.red])

  // Oracle price series effect - only create once when chart is ready
  useEffect(() => {
    if (!chartRef.current || oraclePriceSeriesRef.current) return

    oraclePriceSeriesRef.current = chartRef.current.addSeries(LineSeries, {
      lineWidth: CHART_LINE_WIDTHS.referenceLine as LineWidth,
      priceLineStyle: LineStyle.Dashed,
      visible: false, // Default visibility, will be updated by separate effect
    })

    return () => {
      oraclePriceSeriesRef.current = null
    }
  }, [])

  // Price profile series effect - only create once when chart is ready
  useEffect(() => {
    if (!chartRef.current || priceProfileSeriesRef.current) return

    priceProfileSeriesRef.current = chartRef.current.addCustomSeries(createPriceProfileSeries(), {
      autoscaleInfoProvider: () => null, // The bars should not stretch the price scale
    })

    return () => {
      priceProfileSeriesRef.current = null
    }
  }, [])

  useEffect(() => {
    priceProfileSeriesRef.current?.applyOptions({ bars: priceProfile ?? [] })
  }, [priceProfile])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !onPriceProfileHover) return

    const handlePointer = ({ point, sourceEvent }: MouseEventParams) => {
      const series = priceProfileSeriesRef.current
      const isOverProfile = point && point.x >= chart.paneSize().width * (1 - PRICE_PROFILE_WIDTH_RATIO)
      const price = isOverProfile && series?.coordinateToPrice(point.y)
      const bar = price && series?.options().bars.find(({ low, high }) => price >= low && price <= high)
      onPriceProfileHover(
        bar && sourceEvent ? { id: bar.id, clientX: sourceEvent.clientX, clientY: sourceEvent.clientY } : undefined,
      )
    }
    chart.subscribeCrosshairMove(handlePointer)
    chart.subscribeClick(handlePointer) // A tap does not move the crosshair
    return () => {
      chart.unsubscribeCrosshairMove(handlePointer)
      chart.unsubscribeClick(handlePointer)
    }
  }, [onPriceProfileHover])

  // A series without data has no price scale, so the price profile follows the candles or, without any, the oracle price
  useEffect(() => {
    priceProfileSeriesRef.current?.setData(
      ohlcData?.length ? ohlcData.map(({ time, close }) => ({ time, value: close })) : (oraclePriceData ?? []),
    )
  }, [ohlcData, oraclePriceData])

  // Update OHLC data and price formatting when it changes
  useEffect(() => {
    if (!chartRef.current || !candlestickSeriesRef.current || !ohlcData) return

    const priceFormat = getPriceFormat(ohlcData)
    candlestickSeriesRef.current.setData(ohlcData)
    candlestickSeriesRef.current.applyOptions({ priceFormat })
    chartRef.current.applyOptions({ localization: { priceFormatter: priceFormat.formatter } })
    restoreVisibleRangeAfterDataUpdate()
  }, [ohlcData, restoreVisibleRangeAfterDataUpdate])

  useChartRightOffset({
    chartRef,
    hasSeriesData,
    offsetRatio: priceProfile?.length ? PRICE_PROFILE_OFFSET_RATIO : undefined,
  })

  // Update oracle price data and scaling when they change
  useEffect(() => {
    if (!oraclePriceSeriesRef.current || !oraclePriceData) return

    const isOracleOnlyChart = ohlcData?.length === 0

    oraclePriceSeriesRef.current.applyOptions({
      autoscaleInfoProvider: (original: () => AutoscaleInfo | null) => {
        const info = original()
        if (!isOracleOnlyChart || !info?.priceRange) return info

        // Ensure a minimum span (price range, or delta) of 1, adding +1 to the min if that's not the case.
        const { minValue, maxValue } = info.priceRange
        if (maxValue - minValue >= 1) return info

        return { ...info, priceRange: { minValue, maxValue: minValue + 1 } }
      },
    })

    oraclePriceSeriesRef.current.setData(oraclePriceData)
    // Oracle data drives historical pagination only for fallback-only charts.
    // In candle charts, candle updates restore the viewport; restoring here can
    // consume the pending range before the candle page arrives.
    if (isOracleOnlyChart) {
      restoreVisibleRangeAfterDataUpdate()
    }
  }, [ohlcData?.length, oraclePriceData, restoreVisibleRangeAfterDataUpdate])

  // Update oracle price series visibility and color when they change
  useEffect(() => {
    if (!oraclePriceSeriesRef.current) return

    oraclePriceSeriesRef.current.applyOptions({ color: colors.oraclePrice, visible: oraclePriceVisible })
  }, [colors.oraclePrice, oraclePriceVisible])

  useCandleTimeScaleSubscriptions({ chartRef, onVisibleLogicalRangeChange: handleVisibleLogicalRangeChange })

  // Update liquidation range data when it changes
  useEffect(() => {
    const applyRangeData = (
      seriesRef: RefObject<LiquidationRangeSeriesApi | null>,
      priceLinesRef: RefObject<{ top: IPriceLine | null; bottom: IPriceLine | null }> | null,
      data: LiquidationRangePoint[],
    ) => {
      if (!seriesRef.current) return

      seriesRef.current.setData(data)
      if (!priceLinesRef) return

      const latestPoint = data[data.length - 1]
      if (!latestPoint) return

      priceLinesRef.current.top?.applyOptions({ price: latestPoint.upper })
      priceLinesRef.current.bottom?.applyOptions({ price: latestPoint.lower })
    }

    if (!liquidationRange || (!liquidationRange.current && !liquidationRange.new && !liquidationRange.historical)) {
      currentRangeSeriesRef.current?.setData([])
      newRangeSeriesRef.current?.setData([])
      historicalRangeSeriesRef.current.forEach(series => series?.setData([]))
      return
    }

    if (liquidationRange.current) {
      applyRangeData(
        currentRangeSeriesRef,
        currentRangePriceLinesRef,
        normalizeLiquidationRangePoints(liquidationRange.current),
      )
    } else {
      currentRangeSeriesRef.current?.setData([])
    }

    if (liquidationRange.new) {
      applyRangeData(newRangeSeriesRef, newRangePriceLinesRef, normalizeLiquidationRangePoints(liquidationRange.new))
    } else {
      newRangeSeriesRef.current?.setData([])
    }

    // keep historical series in sync with normalized data snapshots
    const historicalRanges = liquidationRange.historical ?? []
    historicalRangeSeriesRef.current.forEach((series, index) => {
      if (!series) return
      const normalized = historicalRanges[index] ? normalizeLiquidationRangePoints(historicalRanges[index]) : []
      series.setData(normalized)
    })
  }, [liquidationRange, liquidationRange?.historical, liqRangeCurrentVisible, liqRangeNewVisible])

  // Update liquidation range series colors and price line styling
  useEffect(() => {
    const applySeriesOptions = (
      series: LiquidationRangeSeriesApi | null,
      options: Partial<LiquidationRangeSeriesOptions>,
    ) => {
      if (series) {
        series.applyOptions(options)
      }
    }

    if (liqRangeCurrentVisible) {
      const appearance = getSeriesAppearance('current', colors)
      applySeriesOptions(currentRangeSeriesRef.current, appearance.seriesOptions)

      currentRangePriceLinesRef.current.top?.applyOptions({
        color: appearance.priceLineColorTop,
        lineStyle: LineStyle.Dashed,
      })
      currentRangePriceLinesRef.current.bottom?.applyOptions({
        color: appearance.priceLineColorBottom,
        lineStyle: LineStyle.Dashed,
      })
    }

    if (liqRangeNewVisible) {
      const appearance = getSeriesAppearance('new', colors)
      applySeriesOptions(newRangeSeriesRef.current, appearance.seriesOptions)

      newRangePriceLinesRef.current.top?.applyOptions({
        color: appearance.priceLineColorTop,
        lineStyle: LineStyle.Dashed,
      })
      newRangePriceLinesRef.current.bottom?.applyOptions({
        color: appearance.priceLineColorBottom,
        lineStyle: LineStyle.Dashed,
      })
    }

    const historicalAppearance = getSeriesAppearance('historical', colors)
    historicalRangeSeriesRef.current.forEach(series => {
      applySeriesOptions(series, historicalAppearance.seriesOptions)
    })
  }, [liqRangeCurrentVisible, liqRangeNewVisible, colors, liquidationRange?.historical])

  // Update latest oracle price when it changes (comes from on chain to keep the last data point as up to date as possible)
  useEffect(() => {
    const value = Number(latestOraclePrice)
    if (
      latestOraclePrice == null ||
      !oraclePriceSeriesRef.current ||
      !oraclePriceData ||
      oraclePriceData[oraclePriceData.length - 1].value === value
    )
      return

    oraclePriceSeriesRef.current.update({ time: oraclePriceData[oraclePriceData.length - 1].time, value })
  }, [latestOraclePrice, oraclePriceData])

  // Set series order effect - ensure proper layering
  useEffect(() => {
    if (!chartRef.current) return

    let order = 0

    // Define all series in order (later = rendered on top): historical, current, new, price profile, OHLC, oracle
    const allSeries = [
      ...historicalRangeSeriesRef.current,
      currentRangeSeriesRef.current,
      newRangeSeriesRef.current,
      priceProfileSeriesRef.current,
      candlestickSeriesRef.current,
      oraclePriceSeriesRef.current,
    ]

    // Set order for all series that exist
    allSeries.forEach(series => {
      if (series) {
        series.setSeriesOrder(order++)
      }
    })
  }, [liquidationRange, liqRangeCurrentVisible, liqRangeNewVisible])

  return <Box sx={{ width: '100%', height: chartHeight, fontVariantNumeric: 'tabular-nums' }} ref={chartContainerRef} />
}
