import { useMemo, useState } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { BAR_X_AXIS, createChartOptions, createPalette, createTooltip } from '@/analytics/features/charts/options'
import { boxLegend } from '@/analytics/features/charts/series'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useTopPools } from '../queries/useTopPools.query'

const FEES_LABEL = t`Fees, 24h`
const CHAINS = ['ethereum', 'arbitrum', 'base', 'optimism', 'polygon', 'fraxtal', 'sonic'] as const

/** Top 10 pools by fees in the last 24h, for one chain */
export function ChartTopPoolsByFees() {
  const [chain, setChain] = useState<(typeof CHAINS)[number]>('ethereum')
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useTopPools({ chain })

  const theme = useTheme()
  const palette = createPalette({ theme })

  const pools = useMemo(() => data ?? [], [data])

  const legendSets = useMemo(() => boxLegend([FEES_LABEL], palette.colors), [palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { ...BAR_X_AXIS, data: pools.map(x => x.name), axisLabel: { rotate: -30, align: 'left' } },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: { name: FEES_LABEL, type: 'bar', data: pools.map(x => x.totalDailyFeesUSD) },
        },
        palette,
      }),
    [legendSets, pools, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`Top pools by fees`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Top pool, 24h`}
            value={pools[0]?.totalDailyFeesUSD}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Top pools combined, 24h`}
            value={data && pools.reduce((a, x) => a + x.totalDailyFeesUSD, 0)}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
      }
      action={
        <>
          <ChartSelect options={CHAINS} activeOption={chain} setActiveOption={setChain} isLoading={loading} />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`The 10 pools that earned the most trading and liquidity fees in the last 24 hours on the selected chain.`}
      />
    </EChartsCard>
  )
}
