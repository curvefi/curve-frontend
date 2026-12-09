import { useState, useMemo } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { createChartOptions, createPalette, createTooltip, timeToCategory } from '@/analytics/features/charts/options'
import { type Period, DAYS } from '@/analytics/features/charts/types'
import { llama } from '@/analytics/llamadash'
import { useCrvUsdPriceHistory } from '@evm-ui/queries/crvusd-price.query'
import { useTheme } from '@mui/material/styles'
import type { Amount } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import type { LegendItem } from '@ui/features/charts/LegendSet'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'

const PRICE_LABEL = t`Price`
const PERIODS = ['7d', '1m', '3m', '6m'] as const satisfies Period[]

// Custom formatter to absolute ensure 4 decimals at all times, which deviates from the norm (where $1.000 becomes $1)
const formatter = (val: Amount) =>
  Number(val).toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 })

/** Chart component displaying crvUSD price over time */
export function ChartCrvUsdPrice() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('6m')
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)

  const { data, isFetching: loading, dataUpdatedAt } = useCrvUsdPriceHistory({ days: DAYS[period] })

  const theme = useTheme()
  const palette = createPalette({ theme })

  const legendSets: LegendItem[] = useMemo(
    () => [{ label: PRICE_LABEL, line: { lineStroke: palette.colors[0] } }],
    [palette.colors],
  )

  const chartData = useMemo(
    () =>
      llama(data)
        .map(x => ({ time: new Date(x.timestamp).getTime(), price: x.price }))
        .uniqWith((x, y) => x.time === y.time)
        .orderBy(c => c.time, 'asc')
        .value(),
    [data],
  )

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { data: chartData.map(x => x.time).map(timeToCategory) },
          yAxis: {
            axisLabel: { formatter: (v: number) => formatNumber(v, { unit: 'dollar', abbreviate: false, formatter }) },
            // 0.95 and 1.05 cover 99% of a stablecoin's price range. And you don't want spikes to cause the chart to become unreadable.
            min: Math.max(Math.min(...chartData.map(x => x.price)), 0.95),
            max: Math.min(Math.max(...chartData.map(x => x.price)), 1.05),
          },
          series: { name: PRICE_LABEL, data: chartData.map(x => x.price), type: 'line' },
        },
        palette,
      }),
    [legendSets, chartData, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`crvUSD Price`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Price now`}
            value={chartData.at(-1)?.price}
            valueOptions={{ unit: 'dollar', abbreviate: false, decimals: 4 }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Lowest in period`}
            value={chartData.length ? Math.min(...chartData.map(x => x.price)) : undefined}
            valueOptions={{ unit: 'dollar', abbreviate: false, decimals: 4 }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Highest in period`}
            value={chartData.length ? Math.max(...chartData.map(x => x.price)) : undefined}
            valueOptions={{ unit: 'dollar', abbreviate: false, decimals: 4 }}
          />
        </MetricsGrid>
      }
      action={
        <>
          <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter legendSets={legendSets} description={t`The aggregate price of crvUSD on all Curve pools.`} />
    </EChartsCard>
  )
}
