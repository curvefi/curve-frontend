import { useMemo } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { BAR_X_AXIS, createChartOptions, createPalette, createTooltip } from '@/analytics/features/charts/options'
import { boxLegend } from '@/analytics/features/charts/series'
import { useGauges } from '@/dao/queries/gauges.query'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { recordValues } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'

const GAINED = t`Gained`
const LOST = t`Lost`
const TOP = 8

/** Gauges whose weekly CRV emissions moved the most since last week, gainers then losers. */
export function ChartGaugeMovers() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useGauges({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const { movers, total, gaining } = useMemo(() => {
    const changes = recordValues(data ?? {})
      .filter(g => !g.killed)
      .map(g => ({
        label: g.pool && g.pool.chain !== 'ethereum' ? `${g.title} (${g.pool.chain})` : g.title,
        delta: g.emissions - g.prevEpochEmissions,
        emissions: g.emissions,
      }))
      .toSorted((a, b) => b.delta - a.delta)
    return {
      movers: [...changes.slice(0, TOP).filter(x => x.delta > 0), ...changes.slice(-TOP).filter(x => x.delta < 0)],
      total: changes.reduce((a, x) => a + x.emissions, 0),
      gaining: changes.filter(x => x.delta > 0).length,
    }
  }, [data])

  const legendSets = useMemo(() => boxLegend([GAINED, LOST], palette.colors), [palette.colors])
  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => t`${formatNumber(value, 'token.compact')} CRV / week`),
          xAxis: { ...BAR_X_AXIS, data: movers.map(x => x.label), axisLabel: { rotate: -30, align: 'left' } },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'token.compact') } },
          series: [GAINED, LOST].map(name => ({
            name,
            type: 'bar',
            stack: 'total',
            data: movers.map(x => (x.delta > 0 === (name === GAINED) ? x.delta : null)),
          })),
        },
        palette,
      }),
    [legendSets, movers, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`Gauge weight movers`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`CRV emitted this week`}
            value={data && total}
            valueOptions={{ abbreviate: true }}
          />
          <Metric category="analytics.chartStats" label={t`Gauges gaining`} value={data && gaining} valueOptions={{}} />
        </MetricsGrid>
      }
      action={<ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />}
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Change in each gauge's weekly CRV emissions since last week, set by the veCRV gauge vote. The ${TOP} biggest gains and losses.`}
      />
    </EChartsCard>
  )
}
