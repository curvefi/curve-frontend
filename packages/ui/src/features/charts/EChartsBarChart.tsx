import type { EChartsOption } from 'echarts'
import ReactECharts from 'echarts-for-react'
import { useMemo, type ReactNode } from 'react'
import { useTheme } from '@mui/material/styles'
import { maybe } from '@primitives/objects.utils'
import { useEChartsTooltip } from './useEChartsTooltip'

export type EChartsBarChartTooltipContext<TData> = { datum: TData }

type BarColor<TData> = string | ((datum: TData, index: number) => string)

export type BarSeriesConfig<TSeriesKey extends string> = { key: TSeriesKey; label: string; color: string }

/** One bar per datum, or `series` stacked into one bar per datum. */
type Bars<TData, TYKey, TSeriesKey extends string> =
  | { yKey: TYKey; barColor: BarColor<TData>; yValue?: (datum: TData, index: number) => number; series?: never }
  | { series: BarSeriesConfig<TSeriesKey>[]; yKey?: never; barColor?: never; yValue?: never }

type CategoryAxisValue = string | number
const CHART_LINE_WIDTH = 0.5

const toCategoryAxisValue = (value: unknown): CategoryAxisValue => {
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'number' || typeof value === 'string') return value

  return String(value)
}

export const EChartsBarChart = <
  TData extends Record<string, unknown>,
  TXKey extends Extract<keyof TData, string>,
  TYKey extends Extract<keyof TData, string>,
  TSeriesKey extends Extract<keyof TData, string> = never,
>({
  data,
  height,
  xKey,
  yKey,
  barColor,
  series,
  renderTooltip,
  showVerticalGrid = false,
  xAxisInterval,
  xAxisLabelRotate = 0,
  xTickFormatter,
  yValue,
  yTickFormatter,
}: Bars<TData, TYKey, TSeriesKey> & {
  data: TData[]
  height?: number
  xKey: TXKey
  renderTooltip?: (context: EChartsBarChartTooltipContext<TData>) => ReactNode
  showVerticalGrid?: boolean
  xAxisInterval?: number
  xAxisLabelRotate?: number
  xTickFormatter?: (value: number | string) => string
  yTickFormatter?: (value: number | string) => string
}) => {
  const theme = useTheme()
  const {
    design: { Color, Text },
    typography,
  } = theme

  const gridLineColor = Color.Neutral[300]
  const gridTextColor = Text.TextColors.Tertiary

  const tooltipFormatter = useEChartsTooltip(
    data,
    theme,
    maybe(renderTooltip, render => datum => render({ datum })),
  )
  const xAxisData = useMemo(() => data.map(item => toCategoryAxisValue(item[xKey])), [data, xKey])
  const yAxisData = useMemo(
    () => data.map((item, index) => (yValue ? yValue(item, index) : yKey ? Number(item[yKey]) : 0)),
    [data, yKey, yValue],
  )

  const option: EChartsOption = useMemo(
    () => ({
      animation: false,
      backgroundColor: 'transparent',
      textStyle: { fontFamily: typography.bodyMRegular.fontFamily as string, color: gridTextColor },
      grid: { left: 0, right: 0, bottom: 0, top: 0 },
      xAxis: {
        type: 'category',
        data: xAxisData,
        boundaryGap: false,
        axisLine: { show: true, onZero: false, lineStyle: { color: gridLineColor, width: CHART_LINE_WIDTH } },
        axisTick: { show: true, lineStyle: { color: gridLineColor, width: CHART_LINE_WIDTH } },
        splitLine: {
          show: showVerticalGrid,
          showMaxLine: false,
          lineStyle: { color: gridLineColor, width: CHART_LINE_WIDTH },
        },
        axisLabel: {
          color: gridTextColor,
          align: 'left',
          ...(xAxisInterval != null && { interval: xAxisInterval }),
          ...(xAxisLabelRotate !== 0 && { rotate: xAxisLabelRotate }),
          formatter: (value: string | number, index?: number) => {
            const formatterValue = index == null ? value : (xAxisData[index] ?? value)
            return xTickFormatter ? xTickFormatter(formatterValue) : String(formatterValue)
          },
        },
      },
      yAxis: {
        type: 'value',
        position: 'right',
        axisLine: { show: true, lineStyle: { color: gridLineColor, width: CHART_LINE_WIDTH } },
        axisTick: { show: true, lineStyle: { color: gridLineColor, width: CHART_LINE_WIDTH } },
        splitLine: { lineStyle: { color: gridLineColor, width: CHART_LINE_WIDTH } },
        axisLabel: {
          color: gridTextColor,
          formatter: (value: number) => (yTickFormatter ? yTickFormatter(value) : `${value}`),
        },
      },
      tooltip: {
        trigger: 'axis',
        appendToBody: true,
        axisPointer: { type: 'line', lineStyle: { width: CHART_LINE_WIDTH, color: gridTextColor } },
        formatter: tooltipFormatter,
        backgroundColor: 'transparent',
        borderWidth: 0,
        padding: 0,
      },
      series: series
        ? series.map(({ key, label, color }) => ({
            type: 'bar',
            name: label,
            stack: 'total',
            itemStyle: { color },
            data: data.map(item => Number(item[key])),
          }))
        : [
            {
              type: 'bar',
              data: data.map((item, index) => ({
                value: yAxisData[index],
                itemStyle: { color: typeof barColor === 'function' ? barColor(item, index) : barColor },
              })),
            },
          ],
    }),
    [
      barColor,
      data,
      series,
      gridLineColor,
      gridTextColor,
      showVerticalGrid,
      tooltipFormatter,
      typography.bodyMRegular.fontFamily,
      xAxisInterval,
      xAxisLabelRotate,
      xAxisData,
      xTickFormatter,
      yAxisData,
      yTickFormatter,
    ],
  )

  return <ReactECharts option={option} notMerge autoResize style={{ width: '100%', height }} />
}
