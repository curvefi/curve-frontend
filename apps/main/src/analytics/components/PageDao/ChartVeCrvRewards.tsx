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
import { boxLegend, exportRows, periodStart, stackedSeries } from '@/analytics/features/charts/series'
import type { Period } from '@/analytics/features/charts/types'
import { useVeCrvFeesQuery } from '@/dao/entities/vecrv-fees'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useCrvUsdWeeklyFees } from '../PageHome/queries/useCrvUsdWeeklyFees.query'
import { usePoolsWeeklyFees } from '../PageHome/queries/usePoolsWeeklyFees.query'
import { useVeCrvUsd, WEEK_MS, weeklyToApr } from './queries'

const PERIODS = ['3m', '6m', '1y'] as const satisfies Period[]
const VIEWS = [t`Distributions`, t`APR`] as const
const POOLS = t`Pool fees`
const CRVUSD = t`crvUSD interest`
const APR = t`APR`
const APR_AVG = t`4-week average`
const AVERAGE_WEEKS = 4

type Row = { time: number; values: Record<string, number> }

/** Adds each item's USD to its week; weeks still in progress go to `current` instead of the chart. */
const addWeeks = (rows: Map<number, Row>, items: { timestamp: number; feesUsd: number }[], key: string) =>
  items.forEach(({ timestamp, feesUsd }) => {
    const row = rows.get(timestamp) ?? { time: timestamp, values: {} }
    row.values[key] = (row.values[key] ?? 0) + feesUsd
    rows.set(timestamp, row)
  })

const total = (row: Row | undefined) => Object.values(row?.values ?? {}).reduce((a, b) => a + b, 0)

/** veCRV rewards: weekly fees by source, or the yearly rate they pay */
export function ChartVeCrvRewards() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('1y')
  const [view, setView] = useState<(typeof VIEWS)[number]>(VIEWS[0])
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const [now] = useState(Date.now)
  const pools = usePoolsWeeklyFees({})
  const crvUsd = useCrvUsdWeeklyFees({})
  const distributions = useVeCrvFeesQuery({ weeks: 60 })
  const veCrvUsd = useVeCrvUsd()
  const isApr = view === VIEWS[1]
  const loading = pools.isFetching || crvUsd.isFetching || distributions.isFetching

  const theme = useTheme()
  const palette = createPalette({ theme })

  const { rows, current } = useMemo(() => {
    const since = periodStart(period)
    const done = now - WEEK_MS
    const weeks = new Map<number, Row>()
    addWeeks(weeks, pools.data ?? [], POOLS)
    addWeeks(weeks, crvUsd.data ?? [], CRVUSD)
    const all = [...weeks.values()].toSorted((a, b) => a.time - b.time)
    return { rows: all.filter(x => x.time >= since && x.time <= done), current: all.find(x => x.time > done) }
  }, [pools.data, crvUsd.data, period, now])

  const aprRows = useMemo(() => {
    if (!veCrvUsd.data) return []
    const since = periodStart(period)
    // Distributions are dated by payout; a future date is next week's payout, still filling up.
    const paid = (distributions.data ?? [])
      .filter(x => x.timestamp <= now)
      .toSorted((a, b) => a.timestamp - b.timestamp)
    const aprs = paid.map(x => weeklyToApr(Number(x.feesUsd), veCrvUsd.data!))
    return paid
      .map((x, i) => {
        const last = aprs.slice(Math.max(0, i - AVERAGE_WEEKS + 1), i + 1)
        return {
          time: x.timestamp,
          values: { [APR]: aprs[i], [APR_AVG]: last.reduce((a, b) => a + b, 0) / last.length },
        }
      })
      .filter(x => x.time >= since)
  }, [distributions.data, veCrvUsd.data, period, now])

  const keys = useMemo(() => (isApr ? [APR, APR_AVG] : [POOLS, CRVUSD]), [isApr])
  const shown = isApr ? aprRows : rows
  const legendSets = useMemo(() => boxLegend(keys, palette.colors), [keys, palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, isApr ? 'percent.value' : 'usd.notional')),
          xAxis: { ...(!isApr && BAR_X_AXIS), data: shown.map(x => timeToCategory(x.time)) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, isApr ? 'percent.value' : 'usd.notional') } },
          series: isApr
            ? keys.map(name => ({ name, type: 'line', data: shown.map(r => r.values[name]) }))
            : stackedSeries(keys, shown, 'bar'),
        },
        palette,
      }),
    [legendSets, shown, keys, isApr, palette],
  )

  const sum = rows.reduce((a, r) => a + total(r), 0)
  return (
    <EChartsCard
      source="Curve API"
      updatedAt={pools.dataUpdatedAt}
      title={t`veCRV rewards`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Total in period`}
            value={sum}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Weekly average`}
            value={rows.length ? sum / rows.length : undefined}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Last week`}
            value={total(rows.at(-1))}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`This week so far`}
            value={total(current)}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
      }
      action={
        <>
          <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          <ButtonExport
            filename={isApr ? 'vecrv_apr' : 'vecrv_rewards'}
            data={exportRows(keys, shown)}
            fullscreen={fullscreen}
          />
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
          isApr
            ? t`Each week's payout as a yearly rate on today's veCRV value, with its 4-week average. Past weeks use today's CRV price, so they show what the payout would yield now.`
            : t`Fees sent to veCRV holders each completed week: admin fees from pools and interest from crvUSD mint markets. The week in progress is shown above as "This week so far".`
        }
      />
    </EChartsCard>
  )
}
