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
import { useBadDebt } from '../queries/useBadDebt.query'

const VALUE_LABEL = t`Bad debt`
const MAX_MARKETS = 12

/** Bad debt per market, crvUSD and LlamaLend */
export function ChartBadDebt() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useBadDebt({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const markets = useMemo(
    () =>
      llama(data ?? [])
        .filter(x => x.badDebt > 0)
        .orderBy(x => x.badDebt, 'desc')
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
          xAxis: { ...BAR_X_AXIS, data: markets.map(x => x.market) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: { name: VALUE_LABEL, type: 'bar', data: markets.map(x => x.badDebt) },
        },
        palette,
      }),
    [legendSets, markets, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`Bad debt by market`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Bad debt, all markets`}
            value={data?.reduce((a, x) => a + x.badDebt, 0)}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Markets with bad debt`}
            value={data?.filter(x => x.badDebt > 0).length}
            valueOptions={{}}
          />
        </MetricsGrid>
      }
      action={<ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />}
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Debt that is no longer covered by its collateral, per market, across crvUSD mint markets and LlamaLend. Lower is better; zero means every loan is fully backed.`}
      />
    </EChartsCard>
  )
}
