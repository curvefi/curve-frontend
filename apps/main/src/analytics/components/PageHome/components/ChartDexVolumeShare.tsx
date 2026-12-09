import { type ReactNode, useMemo, useState } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { createChartOptions, createPalette, createTooltip, timeToCategory } from '@/analytics/features/charts/options'
import { periodStart } from '@/analytics/features/charts/series'
import type { Period } from '@/analytics/features/charts/types'
import { llama } from '@/analytics/llamadash'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import type { LegendItem } from '@ui/features/charts/LegendSet'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useAllDexVolume } from '../queries/useAllDexVolume.query'
import { useCurveDexVolume } from '../queries/useCurveDexVolume.query'

const SHARE_LABEL = t`Curve share`
const PERIODS = ['1m', '3m', '6m', '1y', 'all'] as const satisfies Period[]

/** Curve's daily volume as a share of all DEX volume */
export function ChartDexVolumeShare({ toggle }: { toggle?: ReactNode }) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('1y')
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data: curve, isFetching: loadingCurve, dataUpdatedAt } = useCurveDexVolume({})
  const { data: all, isFetching: loadingAll } = useAllDexVolume({})
  const loading = loadingCurve || loadingAll

  const theme = useTheme()
  const palette = createPalette({ theme })

  const legendSets: LegendItem[] = useMemo(
    () => [{ label: SHARE_LABEL, line: { lineStroke: palette.colors[0] } }],
    [palette.colors],
  )

  const chartData = useMemo(() => {
    const since = periodStart(period)
    const allByTime = new Map((all ?? []).map(x => [x.time, x.volume]))
    return llama(curve ?? [])
      .filter(x => x.time >= since && !!allByTime.get(x.time))
      .map(x => ({
        time: x.time,
        share: (100 * Object.values(x.values).reduce((a, b) => a + b, 0)) / allByTime.get(x.time)!,
      }))
      .orderBy(x => x.time, 'asc')
      .value()
  }, [curve, all, period])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'percent.value')),
          xAxis: { data: chartData.map(x => timeToCategory(x.time)) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'percent.value') } },
          series: { name: SHARE_LABEL, data: chartData.map(x => x.share), type: 'line' },
        },
        palette,
      }),
    [legendSets, chartData, palette],
  )

  return (
    <EChartsCard
      source="DefiLlama"
      updatedAt={dataUpdatedAt}
      title={t`Curve share of DEX volume`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Share, latest day`}
            value={chartData.at(-1)?.share}
            valueOptions={{ unit: 'percentage' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Average in period`}
            value={chartData.length ? chartData.reduce((a, x) => a + x.share, 0) / chartData.length : undefined}
            valueOptions={{ unit: 'percentage' }}
          />
        </MetricsGrid>
      }
      action={
        <>
          {toggle}
          <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Curve's daily trading volume as a percentage of volume across all DEXs. A rising share means traders route more of their swaps through Curve.`}
      />
    </EChartsCard>
  )
}
