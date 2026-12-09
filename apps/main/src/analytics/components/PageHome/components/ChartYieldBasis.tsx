import { useMemo } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { createChartOptions, createPalette, createTooltip, timeToCategory } from '@/analytics/features/charts/options'
import { llama } from '@/analytics/llamadash'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { notFalsy } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import type { LegendItem } from '@ui/features/charts/LegendSet'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useYieldBasis } from '../queries/useYieldBasis.query'

const APY_LABEL = t`crvUSD allocated`
const AVG_LABEL = t`AMM debt`

/** crvUSD lent to Yield Basis over time */
export function ChartYieldBasis() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useYieldBasis({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const legendSets: LegendItem[] = useMemo(
    () => [
      { label: APY_LABEL, line: { lineStroke: palette.colors[0] } },
      { label: AVG_LABEL, line: { lineStroke: palette.colors[1] } },
    ],
    [palette.colors],
  )

  const chartData = useMemo(
    () =>
      llama(data?.history ?? [])
        .map(x => ({ time: x.timestamp, apy: x.ybTotalAllocated, avg: x.ybTotalAmmDebt }))
        .orderBy(x => x.time, 'asc')
        .value(),
    [data],
  )

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { data: chartData.map(x => timeToCategory(x.time)) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: [
            { name: APY_LABEL, data: chartData.map(x => x.apy), type: 'line' },
            { name: AVG_LABEL, data: chartData.map(x => x.avg), type: 'line' },
          ],
        },
        palette,
      }),
    [legendSets, chartData, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`Yield Basis: crvUSD lent and volume`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`crvUSD allocated`}
            value={chartData.at(-1)?.apy}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`AMM debt`}
            value={chartData.at(-1)?.avg}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Volume, 7d`}
            value={data?.volume.volume7d}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
      }
      action={
        <>
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        description={notFalsy(
          t`crvUSD the DAO has allocated to Yield Basis, and how much of it its AMMs have drawn as debt.`,
          data && t`Yield Basis traded ${formatNumber(data.volume.volume7d, 'usd.notional')} in the last 7 days.`,
        ).join(' ')}
      />
    </EChartsCard>
  )
}
