import { type ReactNode, useMemo, useState } from 'react'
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
import { boxLegend, exportRows, foldSeries, periodStart, stackedSeries } from '@/analytics/features/charts/series'
import type { Period } from '@/analytics/features/charts/types'
import { llama } from '@/analytics/llamadash'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useCurveDexVolume } from '../queries/useCurveDexVolume.query'

const PERIODS = ['1m', '3m', '6m', '1y'] as const satisfies Period[]

/** Curve DEX volume over time, stacked by chain */
export function ChartCurveDexVolume({ toggle }: { toggle?: ReactNode }) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('3m')
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading } = useCurveDexVolume({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const { keys, rows } = useMemo(() => {
    const since = periodStart(period)
    return foldSeries(
      llama(data ?? [])
        .filter(x => x.time >= since)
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
      title={t`DEX volume by chain`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      action={
        <>
          {toggle}
          <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          <ButtonExport filename="curve_dex_volume_by_chain" data={exportRows(keys, rows)} fullscreen={fullscreen} />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Daily trading volume on Curve pools, split by chain. Volume drives the fees paid to LPs and veCRV holders. Source: DefiLlama.`}
      />
    </EChartsCard>
  )
}
