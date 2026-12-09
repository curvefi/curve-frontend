import { type ReactNode, useMemo, useState } from 'react'
import { ButtonExport } from '@/analytics/features/charts/components/ButtonExport'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { RowMetrics } from '@/analytics/features/charts/components/RowMetrics'
import { useChainPicker } from '@/analytics/features/charts/components/useChainPicker'
import {
  BAR_X_AXIS,
  createChartOptions,
  createPalette,
  createTooltip,
  timeToCategory,
} from '@/analytics/features/charts/options'
import {
  ALL_CHAINS,
  boxLegend,
  exportRows,
  foldSeries,
  periodStart,
  pickChain,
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
import { useCurveFees } from '../queries/useCurveFees.query'

const PERIODS = ['3m', '6m', '1y'] as const satisfies Period[]
const VIEWS = [t`By source`, t`By chain`] as const
const WEEK_MS = 7 * 86_400_000

/** Fees Curve paid out each week, to LPs and veCRV holders, or by chain */
export function ChartFeesEarned({ toggle }: { toggle?: ReactNode }) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('1y')
  const [view, setView] = useState<(typeof VIEWS)[number]>(VIEWS[0])
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useCurveFees({})
  const byChain = view === VIEWS[1]

  const chains = useMemo(() => data?.byChain.flatMap(x => Object.keys(x.values)), [data])
  const { chain, picker } = useChainPicker(chains, loading)

  const theme = useTheme()
  const palette = createPalette({ theme })

  const { keys, rows } = useMemo(() => {
    const since = periodStart(period)
    const days = (byChain ? pickChain(chain, data?.byChain ?? []) : data?.bySource) ?? []
    return foldSeries(
      llama(days.filter(x => x.time >= since))
        .groupBy(x => Math.floor(x.time / WEEK_MS) * WEEK_MS)
        .entries()
        .map(([time, xs]) => ({
          time: Number(time),
          values: toValues(
            xs.flatMap(x => Object.entries(x.values)),
            ([key]) => key,
            ([, value]) => value,
          ),
        }))
        .orderBy(x => x.time, 'asc')
        .value(),
    )
  }, [data, period, byChain, chain])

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
      source="DefiLlama"
      updatedAt={dataUpdatedAt}
      metrics={<RowMetrics rows={rows} kind="flow" averageLabel={t`Weekly average`} />}
      title={t`Fees earned by LPs and veCRV holders`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      action={
        <>
          {toggle}
          {byChain && picker}
          <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          <ButtonExport filename="curve_fees_earned" data={exportRows(keys, rows)} fullscreen={fullscreen} />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        toggleOptions={VIEWS}
        activeToggleOption={view}
        onToggleChange={(_, next) => next && setView(next)}
        description={
          byChain && chain !== ALL_CHAINS
            ? t`Weekly fees paid by traders and borrowers on ${chain}.`
            : t`Weekly fees paid by traders and borrowers across the DEX, crvUSD and LlamaLend. LPs keep their share in the pools; veCRV holders get theirs each week.`
        }
      />
    </EChartsCard>
  )
}
