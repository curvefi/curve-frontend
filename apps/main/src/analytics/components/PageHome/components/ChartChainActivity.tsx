import { useMemo, useState } from 'react'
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
import {
  boxLegend,
  exportRows,
  foldSeries,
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
import { useChainActivity } from '../queries/useChainActivity.query'

const METRICS = [
  { value: 'txs', label: t`Transactions` },
  { value: 'users', label: t`Users` },
] as const
const PERIODS = ['1m', '3m', '6m', '1y'] as const satisfies Period[]

/** Transactions or users per day, stacked by chain */
export function ChartChainActivity() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('3m')
  const [metric, setMetric] = useState<(typeof METRICS)[number]['value']>('txs')
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useChainActivity({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const { keys, rows } = useMemo(() => {
    const since = periodStart(period)
    return foldSeries(
      llama(
        metric === 'txs'
          ? (data?.txs ?? []).map(x => ({ chain: x.chain, time: x.timestamp, value: x.transactions }))
          : (data?.users ?? []).map(x => ({ chain: x.chain, time: x.timestamp, value: x.users })),
      )
        .filter(x => x.time >= since)
        .groupBy(x => x.time)
        .entries()
        .map(([time, xs]) => ({
          time: Number(time),
          values: toValues(
            xs,
            x => x.chain,
            x => x.value,
          ),
        }))
        .orderBy(x => x.time, 'asc')
        .value(),
    )
  }, [data, period, metric])

  const legendSets = useMemo(() => boxLegend(keys, palette.colors), [keys, palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, { abbreviate: true })),
          xAxis: { ...BAR_X_AXIS, data: rows.map(x => timeToCategory(x.time)) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, { abbreviate: true }) } },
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
      title={t`Transactions and users by chain`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      action={
        <>
          <ChartSelect options={METRICS} activeOption={metric} setActiveOption={setMetric} isLoading={loading} />
          <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          <ButtonExport filename="curve_chain_activity" data={exportRows(keys, rows)} fullscreen={fullscreen} />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Daily transactions or unique users across Curve pools, lending, crvUSD and the DAO, split by chain.`}
      />
    </EChartsCard>
  )
}
