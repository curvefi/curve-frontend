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
import { useChainFees } from '../queries/useChainFees.query'

const SPLITS = [
  { key: 'feesToLp', label: t`Liquidity providers` },
  { key: 'feesToDao', label: t`DAO (veCRV)` },
  { key: 'feesToTreasury', label: t`Treasury` },
] as const

const MAX_CHAINS = 10

/** The legacy response shape has no split; those chains show as zero. */

/** Fees earned in the last 24h per chain, split by who receives them */
export function ChartFeeSplitByChain() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useChainFees({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const chains = useMemo(
    () =>
      llama(data ?? [])
        .orderBy(x => x.totalDailyFeesUSD, 'desc')
        .take(MAX_CHAINS)
        .value(),
    [data],
  )

  const legendSets = useMemo(
    () =>
      boxLegend(
        SPLITS.map(s => s.label),
        palette.colors,
      ),
    [palette.colors],
  )

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { ...BAR_X_AXIS, data: chains.map(x => x.chain) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: SPLITS.map(({ key, label }) => ({
            name: label,
            type: 'bar' as const,
            stack: 'total',
            data: chains.map(x => x[key] ?? 0),
          })),
        },
        palette,
      }),
    [legendSets, chains, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`Where fees go, last 24h`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Fees, 24h`}
            value={data?.reduce((a, x) => a + x.totalDailyFeesUSD, 0)}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`To veCRV, 24h`}
            value={data?.reduce((a, x) => a + (x.feesToDao ?? 0), 0)}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`To liquidity providers, 24h`}
            value={data?.reduce((a, x) => a + (x.feesToLp ?? 0), 0)}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
      }
      action={<ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />}
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Trading and liquidity fees from the last 24 hours on the top ${MAX_CHAINS} chains, split by who receives them. Most fees go to liquidity providers; the DAO share is paid to veCRV holders.`}
      />
    </EChartsCard>
  )
}
