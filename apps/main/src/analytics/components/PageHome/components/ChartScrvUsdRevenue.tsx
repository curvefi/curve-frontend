import { useMemo } from 'react'
import { formatUnits } from 'viem'
import { ButtonExport } from '@/analytics/features/charts/components/ButtonExport'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import {
  BAR_X_AXIS,
  createChartOptions,
  createPalette,
  createTooltip,
  timeToCategory,
} from '@/analytics/features/charts/options'
import { boxLegend } from '@/analytics/features/charts/series'
import { useScrvUsdRevenue } from '@/loan/entities/scrvusd-revenue.query'
import { useTheme } from '@mui/material/styles'
import { formatDate } from '@primitives/date.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { constQ } from '@ui/features/queries/util'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useScrvUsdStaked } from '../queries/useScrvUsdStaked.query'

const REVENUE_LABEL = t`Paid to savers`

/** Weekly revenue distributed to scrvUSD holders */
export function ChartScrvUsdRevenue() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useScrvUsdRevenue({})
  const staked = useScrvUsdStaked({})
  const last = useMemo(() => data?.history.toSorted((a, b) => b.timestamp - a.timestamp)[0], [data])

  const theme = useTheme()
  const palette = createPalette({ theme })

  const chartData = useMemo(
    () => (data?.epochs ?? []).map(x => ({ time: x.startDate.getTime(), value: x.weeklyRevenue })),
    [data],
  )

  const legendSets = useMemo(() => boxLegend([REVENUE_LABEL], palette.colors), [palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { ...BAR_X_AXIS, data: chartData.map(x => timeToCategory(x.time)) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: { name: REVENUE_LABEL, data: chartData.map(x => x.value), type: 'bar' },
        },
        palette,
      }),
    [legendSets, chartData, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`scrvUSD revenue paid out`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Last distribution`}
            value={last && Number(formatUnits(last.gain, 18))}
            valueOptions={{ unit: 'dollar' }}
            notional={constQ(maybe(last, x => formatDate(x.timestamp)) ?? null)}
          />
          <Metric
            category="analytics.chartStats"
            label={t`crvUSD staked`}
            value={staked.data}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
      }
      action={
        <>
          <ButtonExport filename="scrvusd_revenue" data={{ revenue: chartData }} fullscreen={fullscreen} />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`crvUSD paid each week to scrvUSD holders, from interest that crvUSD borrowers pay.`}
      />
    </EChartsCard>
  )
}
