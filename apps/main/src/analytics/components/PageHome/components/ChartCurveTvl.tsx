import { useMemo, useState } from 'react'
import { ButtonExport } from '@/analytics/features/charts/components/ButtonExport'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { RowMetrics } from '@/analytics/features/charts/components/RowMetrics'
import { useChainPicker } from '@/analytics/features/charts/components/useChainPicker'
import { createChartOptions, createPalette, createTooltip, timeToCategory } from '@/analytics/features/charts/options'
import {
  boxLegend,
  exportRows,
  foldSeries,
  pickChain,
  periodStart,
  stackedSeries,
  toValues,
} from '@/analytics/features/charts/series'
import type { Period } from '@/analytics/features/charts/types'
import { llama } from '@/analytics/llamadash'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useCurveTvl } from '../queries/useCurveTvl.query'

const PERIODS = ['1m', '3m', '6m', '1y'] as const satisfies Period[]

/** Curve TVL over time, stacked by chain */
export function ChartCurveTvl() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('1y')
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useCurveTvl({})

  const chains = useMemo(() => data?.map(x => x.chain), [data])
  const { chain, picker } = useChainPicker(chains, loading)

  const theme = useTheme()
  const palette = createPalette({ theme })

  const { keys, rows } = useMemo(() => {
    const since = periodStart(period)
    return foldSeries(
      pickChain(
        chain,
        llama(data ?? [])
          .filter(x => x.time >= since)
          .groupBy(x => x.time)
          .entries()
          .map(([time, xs]) => ({
            time: Number(time),
            values: toValues(
              xs,
              x => x.chain,
              x => x.tvl,
            ),
          }))
          .orderBy(x => x.time, 'asc')
          .value(),
      ),
    )
  }, [data, period, chain])

  const legendSets = useMemo(() => boxLegend(keys, palette.colors), [keys, palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { data: rows.map(x => timeToCategory(x.time)) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: stackedSeries(keys, rows, 'line'),
        },
        palette,
      }),
    [legendSets, rows, keys, palette],
  )

  return (
    <EChartsCard
      source="DefiLlama"
      updatedAt={dataUpdatedAt}
      metrics={<RowMetrics rows={rows} kind="level" />}
      title={t`Curve TVL by chain`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      action={
        <>
          {picker}
          <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          <ButtonExport filename="curve_tvl_by_chain" data={exportRows(keys, rows)} fullscreen={fullscreen} />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Total value locked in Curve pools and LlamaLend, split by chain.`}
      />
    </EChartsCard>
  )
}
