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
import { maybe } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useCrvUsdWeeklyFees } from '../PageHome/queries/useCrvUsdWeeklyFees.query'
import { usePoolsWeeklyFees } from '../PageHome/queries/usePoolsWeeklyFees.query'
import { useVoteIncentives } from '../PageHome/queries/useVoteIncentives.query'
import { useVeCrvUsd, WEEK_MS, weeklyIncentivesAt, weeklyToApr } from './queries'

const PERIODS = ['3m', '6m', '1y'] as const satisfies Period[]
const VIEWS = [t`Paid to veCRV`, t`Collected by source`, t`APR`] as const
const PAID = t`Paid to veCRV`
const POOLS = t`Pool fees`
const CRVUSD = t`crvUSD interest`
const APR = t`APR`
const APR_AVG = t`4-week average`
const APR_INCENTIVES = t`With vote incentives`
const AVERAGE_WEEKS = 4

type Row = { time: number; values: Record<string, number> }

/** Adds each item's USD to its week. */
const addWeeks = (rows: Map<number, Row>, items: { timestamp: number; feesUsd: number }[], key: string) =>
  items.forEach(({ timestamp, feesUsd }) => {
    const row = rows.get(timestamp) ?? { time: timestamp, values: {} }
    row.values[key] = (row.values[key] ?? 0) + feesUsd
    rows.set(timestamp, row)
  })

const total = (row: Row | undefined) => Object.values(row?.values ?? {}).reduce((a, b) => a + b, 0)

/** veCRV rewards: what was paid each week, what the DAO collected by source, or the yearly rate paid */
export function ChartVeCrvRewards() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('1y')
  const [view, setView] = useState<(typeof VIEWS)[number]>(VIEWS[0])
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const [now] = useState(Date.now)
  const pools = usePoolsWeeklyFees({})
  const crvUsd = useCrvUsdWeeklyFees({})
  const distributions = useVeCrvFeesQuery({ weeks: 60 })
  const veCrvUsd = useVeCrvUsd()
  const incentives = useVoteIncentives({})
  const isCollected = view === VIEWS[1]
  const isApr = view === VIEWS[2]
  const loading = pools.isFetching || crvUsd.isFetching || distributions.isFetching

  const theme = useTheme()
  const palette = createPalette({ theme })

  // Collected weeks are dated by their start; the one in progress is left out here (see ChartWeekFees).
  const collected = useMemo(() => {
    const done = now - WEEK_MS
    const weeks = new Map<number, Row>()
    addWeeks(weeks, pools.data ?? [], POOLS)
    addWeeks(weeks, crvUsd.data ?? [], CRVUSD)
    const all = [...weeks.values()].toSorted((a, b) => a.time - b.time)
    return all.filter(x => x.time <= done)
  }, [pools.data, crvUsd.data, now])

  // Payouts are dated by payout day; a future date is next week's payout, still filling up.
  const paid = useMemo(
    () =>
      (distributions.data ?? [])
        .filter(x => x.timestamp <= now)
        .toSorted((a, b) => a.timestamp - b.timestamp)
        .map(x => ({ time: x.timestamp, values: { [PAID]: Number(x.feesUsd) } })),
    [distributions.data, now],
  )

  const aprs = useMemo(() => {
    if (!veCrvUsd.data) return []
    const rates = paid.map(x => weeklyToApr(x.values[PAID], veCrvUsd.data!))
    return paid.map((x, i) => {
      const last = rates.slice(Math.max(0, i - AVERAGE_WEEKS + 1), i + 1)
      const bribes = maybe(weeklyIncentivesAt(incentives.data?.rounds ?? [], x.time), usd =>
        weeklyToApr(usd, veCrvUsd.data!),
      )
      return {
        time: x.time,
        values: {
          [APR]: rates[i],
          [APR_AVG]: last.reduce((a, b) => a + b, 0) / last.length,
          ...(bribes != null && { [APR_INCENTIVES]: rates[i] + bribes }),
        },
      }
    })
  }, [paid, veCrvUsd.data, incentives.data])

  const keys = useMemo(
    () => (isApr ? [APR, APR_AVG, APR_INCENTIVES] : isCollected ? [POOLS, CRVUSD] : [PAID]),
    [isApr, isCollected],
  )
  const { shown, usd } = useMemo(() => {
    const since = periodStart(period)
    const inPeriod = (rows: Row[]) => rows.filter(x => x.time >= since)
    const usdRows = inPeriod(isCollected ? collected : paid)
    return { shown: isApr ? inPeriod(aprs) : usdRows, usd: usdRows }
  }, [period, isApr, isCollected, collected, paid, aprs])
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

  const sum = usd.reduce((a, r) => a + total(r), 0)
  return (
    <EChartsCard
      source="Curve API"
      updatedAt={isCollected ? pools.dataUpdatedAt : distributions.dataUpdatedAt}
      title={t`veCRV rewards`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={isCollected ? t`Collected in period` : t`Paid in period`}
            value={sum}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Weekly average`}
            value={usd.length ? sum / usd.length : undefined}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={isCollected ? t`Collected last week` : t`Last payout`}
            value={total(usd.at(-1))}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
      }
      action={
        <>
          <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          <ButtonExport
            filename={isApr ? 'vecrv_apr' : isCollected ? 'vecrv_fees_collected' : 'vecrv_paid'}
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
            ? t`Each week's payout as a yearly rate on today's veCRV value, with its 4-week average. "With vote incentives" adds the bribes paid on Votium and Votemarket that week, spread over all veCRV; voters who chase incentives earn more, others less. Past weeks use today's CRV price.`
            : isCollected
              ? t`Fees the DAO collected each completed week: admin fees from pools and interest from crvUSD mint markets. Collected fees are converted and paid out later, so these totals differ from payouts.`
              : t`USD paid to veCRV holders each week, dated by payout day.`
        }
      />
    </EChartsCard>
  )
}
