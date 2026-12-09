import { useMemo } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { BAR_X_AXIS, createChartOptions, createPalette, createTooltip } from '@/analytics/features/charts/options'
import { boxLegend } from '@/analytics/features/charts/series'
import { llama } from '@/analytics/llamadash'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { usePegKeepers } from '../queries/usePegKeepers.query'

const VALUE_LABEL = t`Profit`
const MAX_MARKETS = 12

/** Lifetime profit per crvUSD PegKeeper */
export function ChartPegKeeperProfit() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = usePegKeepers({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const markets = useMemo(
    () =>
      llama(data ?? [])
        .filter(x => x.totalProfit > 0)
        .orderBy(x => x.totalProfit, 'desc')
        .take(MAX_MARKETS)
        .value(),
    [data],
  )

  const legendSets = useMemo(() => boxLegend([VALUE_LABEL], palette.colors), [palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { ...BAR_X_AXIS, data: markets.map(x => x.pool) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: { name: VALUE_LABEL, type: 'bar', data: markets.map(x => x.totalProfit) },
        },
        palette,
      }),
    [legendSets, markets, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`PegKeeper profit by keeper`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Profit, all time`}
            value={data?.reduce((a, x) => a + x.totalProfit, 0)}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric category="analytics.chartStats" label={t`Peg keepers`} value={data?.length} valueOptions={{}} />
        </MetricsGrid>
      }
      action={<ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />}
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Lifetime profit of each PegKeeper on Ethereum. PegKeepers trade crvUSD back toward $1 and keep the spread as profit for the DAO.`}
      />
    </EChartsCard>
  )
}
