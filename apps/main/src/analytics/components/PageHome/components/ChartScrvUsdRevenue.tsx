import { useMemo } from 'react'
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
import { formatNumber } from '@primitives/number.utils'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'

const REVENUE_LABEL = t`Paid to savers`

/** Weekly revenue distributed to scrvUSD holders */
export function ChartScrvUsdRevenue() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useScrvUsdRevenue({})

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
