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
import { useLendMarkets } from '../queries/useLendMarkets.query'

const DEBT_LABEL = t`Borrowed`
const CEILING_LABEL = t`Supplied`
const MAX_MARKETS = 12

/** Largest LlamaLend markets by amount borrowed, with what lenders supplied */
const lendTotal = (
  data: Record<string, { totalDebtUsd: number; totalAssetsUsd: number }[]>,
  key: 'totalDebtUsd' | 'totalAssetsUsd',
) =>
  Object.values(data)
    .flat()
    .reduce((a, x) => a + x[key], 0)

export function ChartLendMarkets() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useLendMarkets({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const markets = useMemo(
    () =>
      llama(Object.entries(data ?? {}).flatMap(([chain, markets]) => markets.map(m => ({ ...m, chain }))))
        .orderBy(x => x.totalDebtUsd, 'desc')
        .take(MAX_MARKETS)
        .value(),
    [data],
  )

  const legendSets = useMemo(() => boxLegend([DEBT_LABEL, CEILING_LABEL], palette.colors), [palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: {
            ...BAR_X_AXIS,
            data: markets.map(x => (x.chain === 'ethereum' ? x.name : `${x.name} (${x.chain})`)),
          },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: [
            { name: DEBT_LABEL, type: 'bar', data: markets.map(x => x.totalDebtUsd) },
            { name: CEILING_LABEL, type: 'bar', data: markets.map(x => x.totalAssetsUsd) },
          ],
        },
        palette,
      }),
    [legendSets, markets, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`LlamaLend borrowed and supplied`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Borrowed`}
            value={data && lendTotal(data, 'totalDebtUsd')}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Supplied`}
            value={data && lendTotal(data, 'totalAssetsUsd')}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Utilization`}
            value={data && (100 * lendTotal(data, 'totalDebtUsd')) / lendTotal(data, 'totalAssetsUsd')}
            valueOptions={{ unit: 'percentage' }}
          />
        </MetricsGrid>
      }
      action={<ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />}
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`The ${MAX_MARKETS} largest LlamaLend markets on all chains. The gap between supplied and borrowed is what lenders can still withdraw; a small gap means high utilization and higher rates.`}
      />
    </EChartsCard>
  )
}
