import ReactECharts, { type EChartsOption } from 'echarts-for-react'
import { useMemo, useRef, type ReactNode } from 'react'
import Box from '@mui/material/Box'
import { useTheme } from '@mui/material/styles'
import { maybe } from '@primitives/objects.utils'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useLatestValueRef } from '@ui/hooks/useLatestValueRef'
import { useResizeObserver } from '@ui/hooks/useResizeObserver'
import type { ChartLineDashPattern } from './chart.utils'
import { useEChartsTooltip } from './useEChartsTooltip'

const { FontSize } = SizesAndSpaces

export type LineSeriesConfig<TSeriesKey extends string> = {
  key: TSeriesKey
  label: string
  color: string
  dash?: ChartLineDashPattern
  strokeWidth?: number
}

type EChartsLineChartTooltipContext<TData, TSeriesKey extends string> = {
  datum: TData
  visibleSeries: LineSeriesConfig<TSeriesKey>[]
}

type EChartsLineMarkLine = { value: number; label?: string; color: string; dash?: ChartLineDashPattern }

/** Derive y-axis bounds from all visible series so toggling legend items adjusts the range */
const getYAxisBounds = <TData extends Record<string, unknown>, TSeriesKey extends string>(
  data: TData[],
  activeSeries: LineSeriesConfig<TSeriesKey>[],
  paddingRatio: number,
): { yMin: number; yMax: number } => {
  const values = data.flatMap(item => activeSeries.map(s => Number(item[s.key])).filter(Number.isFinite))
  if (!values.length) return { yMin: 0, yMax: 0 }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const padding = max - min < 1e-10 ? 0.1 : (max - min) * paddingRatio
  return { yMin: min - padding, yMax: max + padding }
}

export const EChartsLineChart = <
  TData extends Record<string, unknown>,
  TSeriesKey extends Extract<keyof TData, string>,
  TXKey extends Extract<keyof TData, string>,
>({
  data,
  height,
  xKey,
  series,
  visibleSeries,
  xTickFormatter,
  yTickFormatter,
  renderTooltip,
  xAxisType,
  markLines,
  yPaddingRatio = 0.2,
}: {
  data: TData[]
  height?: number
  xKey: TXKey
  series: LineSeriesConfig<TSeriesKey>[]
  visibleSeries?: TSeriesKey[]
  xTickFormatter?: (value: number | string) => string
  yTickFormatter?: (value: number | string) => string
  renderTooltip?: (context: EChartsLineChartTooltipContext<TData, TSeriesKey>) => ReactNode
  xAxisType?: 'time' | 'value'
  markLines?: EChartsLineMarkLine[]
  /** Sets the padding ratio for the y-axis, used to add space above and below the data points */
  yPaddingRatio?: number
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [width] = useResizeObserver(containerRef, { dimension: 'width' })
  const theme = useTheme()
  const {
    design: { Color, Text },
    typography,
  } = theme

  const gridLineColor = Color.Neutral[300]
  const gridTextColor = Text.TextColors.Tertiary

  const xTickFormatterRef = useLatestValueRef(xTickFormatter)
  const yTickFormatterRef = useLatestValueRef(yTickFormatter)

  const activeSeries = useMemo(
    () => (visibleSeries ? series.filter(item => visibleSeries.includes(item.key)) : series),
    [series, visibleSeries],
  )

  const { yMin, yMax } = useMemo(
    () => getYAxisBounds(data, activeSeries, yPaddingRatio),
    [data, activeSeries, yPaddingRatio],
  )

  const tooltipFormatter = useEChartsTooltip(
    data,
    theme,
    maybe(renderTooltip, render => datum => render({ datum, visibleSeries: activeSeries })),
  )

  const option: EChartsOption = useMemo(
    () => ({
      animation: false,
      textStyle: { fontFamily: typography.bodyMRegular.fontFamily as string },
      grid: { left: 0, top: 0, right: 0, bottom: markLines?.some(ml => ml.label) ? 24 : 0 },
      xAxis: {
        type: xAxisType ?? 'time',
        axisLine: { show: false },
        axisTick: { show: true, lineStyle: { color: gridLineColor, width: 0.5 } },
        splitLine: { show: true, lineStyle: { color: gridLineColor, width: 0.5, type: 'solid' } },
        axisLabel: {
          color: gridTextColor,
          fontSize: FontSize.xs.desktop,
          hideOverlap: true,
          showMinLabel: true,
          showMaxLabel: false,
          align: 'left',
          formatter: (value: string | number) => {
            if (!xTickFormatterRef.current) return String(value)
            return xTickFormatterRef.current(value)
          },
        },
      },
      yAxis: {
        type: 'value',
        position: 'right',
        min: yMin,
        max: yMax,
        axisLine: { show: false },
        axisTick: { show: true, lineStyle: { color: gridLineColor, width: 0.5 } },
        splitLine: { show: true, lineStyle: { color: gridLineColor, width: 0.5, type: 'solid' } },
        axisLabel: {
          color: gridTextColor,
          fontSize: FontSize.xs.desktop,
          showMinLabel: false,
          showMaxLabel: false,
          formatter: (value: number) => (yTickFormatterRef.current ? yTickFormatterRef.current(value) : `${value}`),
        },
      },
      tooltip: {
        trigger: 'axis',
        appendToBody: true,
        axisPointer: { type: 'line', lineStyle: { width: 1, color: gridTextColor } },
        formatter: tooltipFormatter,
        backgroundColor: 'transparent',
        borderWidth: 0,
        padding: 0,
      },
      series: activeSeries.map((line, index) => ({
        name: line.label,
        type: 'line',
        data: data.map(item => [item[xKey], Number(item[line.key])]),
        showSymbol: false,
        symbol: 'circle',
        symbolSize: 4,
        itemStyle: { color: line.color },
        lineStyle: { color: line.color, width: line.strokeWidth ?? 2, ...(line.dash && { type: line.dash }) },
        ...(index === 0 &&
          markLines?.length && {
            markLine: {
              silent: true,
              symbol: ['none', 'none'],
              lineStyle: { width: 1 },
              data: markLines
                .filter(markLine => Number.isFinite(markLine.value))
                .map(markLine => ({
                  xAxis: markLine.value,
                  ...(markLine.label && {
                    label: {
                      show: true,
                      formatter: markLine.label,
                      position: 'start' as const,
                      color: '#fff',
                      fontSize: FontSize.xs.desktop,
                      backgroundColor: markLine.color,
                      padding: [2, 4],
                      offset: [0, 0],
                    },
                  }),
                  ...((markLine.color || markLine.dash) && {
                    lineStyle: {
                      ...(markLine.color && { color: markLine.color }),
                      ...(markLine.dash && { type: markLine.dash }),
                    },
                  }),
                })),
            },
          }),
      })),
    }),
    [
      activeSeries,
      data,
      gridLineColor,
      gridTextColor,
      markLines,
      tooltipFormatter,
      typography.bodyMRegular.fontFamily,
      xAxisType,
      xKey,
      xTickFormatterRef,
      yMax,
      yMin,
      yTickFormatterRef,
    ],
  )

  return (
    <Box ref={containerRef}>
      <ReactECharts
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Existing violation before enabling this rule.
        option={option}
        notMerge
        // autoResize can miss parent width changes, so observe the parent instead.
        autoResize={false}
        style={{ width: width || '100%', height }}
      />
    </Box>
  )
}
