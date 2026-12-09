import { useMemo, useState } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import {
  BAR_X_AXIS,
  createChartOptions,
  createPalette,
  createTooltip,
  timeToCategory,
} from '@/analytics/features/charts/options'
import { boxLegend, foldSeries, periodStart, stackedSeries, toValues } from '@/analytics/features/charts/series'
import type { Period } from '@/analytics/features/charts/types'
import { llama } from '@/analytics/llamadash'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useCrvUsdWeeklyFees } from '../queries/useCrvUsdWeeklyFees.query'

const PERIODS = ['3m', '6m', '1y'] as const satisfies Period[]

/** Weekly crvUSD mint market fees, stacked by collateral */
export function ChartCrvUsdFeesByCollateral() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('1y')
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useCrvUsdWeeklyFees({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const { keys, rows } = useMemo(() => {
    const since = periodStart(period)
    return foldSeries(
      llama(data ?? [])
        .filter(x => x.timestamp >= since)
        .groupBy(x => x.timestamp)
        .entries()
        .map(([time, xs]) => ({
          time: Number(time),
          values: toValues(
            xs,
            x => x.collateral,
            x => x.feesUsd,
          ),
        }))
        .orderBy(x => x.time, 'asc')
        .value(),
    )
  }, [data, period])

  const legendSets = useMemo(() => boxLegend(keys, palette.colors), [keys, palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { ...BAR_X_AXIS, data: rows.map(x => timeToCategory(x.time)) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: stackedSeries(keys, rows, 'bar'),
        },
        palette,
      }),
    [legendSets, rows, keys, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`crvUSD mint market fees by collateral`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Fees last week`}
            value={rows.length ? Object.values(rows.at(-1)!.values).reduce((a, b) => a + b, 0) : undefined}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Fees in period`}
            value={rows.length ? rows.flatMap(x => Object.values(x.values)).reduce((a, b) => a + b, 0) : undefined}
            valueOptions={{ unit: 'dollar' }}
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
      <ChartFooter
        legendSets={legendSets}
        description={t`Interest paid each week by crvUSD borrowers, split by collateral type. This interest is part of what veCRV holders earn.`}
      />
    </EChartsCard>
  )
}
