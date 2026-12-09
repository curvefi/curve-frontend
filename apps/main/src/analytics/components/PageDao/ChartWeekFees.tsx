import { useMemo, useState } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { BAR_X_AXIS, createChartOptions, createPalette, createTooltip } from '@/analytics/features/charts/options'
import { boxLegend, OTHER_LABEL } from '@/analytics/features/charts/series'
import { useVeCrvFeesQuery } from '@/dao/entities/vecrv-fees'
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
import { useCrvUsdWeeklyFees } from '../PageHome/queries/useCrvUsdWeeklyFees.query'
import { useLastFeeConversion } from '../PageHome/queries/useLastFeeConversion.query'
import { usePendingPoolFees } from '../PageHome/queries/usePendingPoolFees.query'
import { usePoolsWeeklyFees } from '../PageHome/queries/usePoolsWeeklyFees.query'
import { WEEK_MS } from './queries'

const VIEWS = [t`By source`, t`Waiting in pools`] as const
const POOLS = t`Pool fees`
const CRVUSD = t`crvUSD interest`
const PENDING = t`Unclaimed admin fees`
const TOP = 7

type Source = { label: string; usd: number; kind: string }

const sum = (items: { usd: number }[]) => items.reduce((a, b) => a + b.usd, 0)

/** Keeps the biggest sources and folds the rest into one bar. */
const topWithOther = (items: Source[], kind: string, otherLabel: string, top = TOP) => {
  const sorted = items.filter(x => x.kind === kind).toSorted((a, b) => b.usd - a.usd)
  const rest = sorted.slice(top)
  return rest.length ? [...sorted.slice(0, top), { label: otherLabel, usd: sum(rest), kind }] : sorted
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Fees building up in the week in progress, by where they come from. */
export function ChartWeekFees() {
  const [view, setView] = useState<(typeof VIEWS)[number]>(VIEWS[0])
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const pools = usePoolsWeeklyFees({})
  const crvUsd = useCrvUsdWeeklyFees({})
  const pending = usePendingPoolFees({})
  const distributions = useVeCrvFeesQuery({ weeks: 2 })
  const lastConversion = useLastFeeConversion({})
  const [now] = useState(Date.now)
  // The distributor dates the payout being filled by its payout day, so it is the one in the future.
  const nextPayout = useMemo(() => distributions.data?.find(x => x.timestamp > now), [distributions.data, now])
  const waiting = view === VIEWS[1]
  const loading = waiting ? pending.isFetching : pools.isFetching || crvUsd.isFetching

  const theme = useTheme()
  const palette = createPalette({ theme })

  // Weeks are dated by their start; the latest one is the week in progress.
  const week = useMemo(() => {
    const starts = [...(pools.data ?? []), ...(crvUsd.data ?? [])].map(x => x.timestamp)
    if (!starts.length) return undefined
    const start = Math.max(...starts)
    const inWeek = (time: number) => (x: { timestamp: number }) => x.timestamp === time
    const sources = [
      ...(pools.data ?? [])
        .filter(inWeek(start))
        .map(x => ({ label: t`${capitalize(x.chain)} pools`, usd: x.feesUsd, kind: POOLS })),
      ...(crvUsd.data ?? [])
        .filter(inWeek(start))
        .map(x => ({ label: `crvUSD ${x.collateral}`, usd: x.feesUsd, kind: CRVUSD })),
    ]
    const last = [...(pools.data ?? []), ...(crvUsd.data ?? [])]
      .filter(inWeek(start - WEEK_MS))
      .map(x => ({ usd: x.feesUsd }))
    return { start, sources, lastWeek: sum(last) }
  }, [pools.data, crvUsd.data])

  const waitingPools = useMemo(
    () => (pending.data ?? []).map(x => ({ label: `${x.name} (${x.chain})`, usd: x.usdValue, kind: PENDING })),
    [pending.data],
  )

  const keys = useMemo(() => (waiting ? [PENDING] : [POOLS, CRVUSD]), [waiting])
  const bars = useMemo(
    () =>
      waiting
        ? topWithOther(waitingPools, PENDING, OTHER_LABEL, 12)
        : [
            ...topWithOther(week?.sources ?? [], POOLS, t`Other chains`),
            ...topWithOther(week?.sources ?? [], CRVUSD, t`Other crvUSD markets`),
          ].toSorted((a, b) => b.usd - a.usd),
    [waiting, waitingPools, week],
  )
  const legendSets = useMemo(() => boxLegend(keys, palette.colors), [keys, palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { ...BAR_X_AXIS, data: bars.map(x => x.label), axisLabel: { rotate: -30, align: 'left' } },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          // one series per kind, so pool fees and crvUSD interest keep their own color and legend entry
          series: keys.map(name => ({
            name,
            type: 'bar',
            stack: 'total',
            data: bars.map(x => (x.kind === name ? x.usd : null)),
          })),
        },
        palette,
      }),
    [legendSets, bars, keys, palette],
  )

  const soFar = sum(week?.sources ?? [])
  return (
    <EChartsCard
      source="Curve API"
      updatedAt={waiting ? pending.dataUpdatedAt : pools.dataUpdatedAt}
      title={t`Fees this week`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          {waiting ? (
            <>
              <Metric
                category="analytics.chartStats"
                label={t`Waiting in pools`}
                value={pending.data && sum(waitingPools)}
                valueOptions={{ unit: 'dollar' }}
              />
              <Metric
                category="analytics.chartStats"
                label={t`Pools with fees`}
                value={pending.data && waitingPools.filter(x => x.usd > 0).length}
                valueOptions={{}}
              />
            </>
          ) : (
            <>
              <Metric
                category="analytics.chartStats"
                label={t`Next payout so far`}
                value={nextPayout && Number(nextPayout.feesUsd)}
                valueOptions={{ unit: 'dollar' }}
                notional={constQ(maybe(nextPayout, ({ timestamp }) => t`Pays out ${formatDate(timestamp)}`) ?? null)}
              />
              <Metric
                category="analytics.chartStats"
                label={t`Collected so far`}
                value={week && soFar}
                valueOptions={{ unit: 'dollar' }}
                notional={constQ(
                  maybe(lastConversion.data, time => t`Last converted ${formatDate(time, 'long')}`) ?? null,
                )}
              />
              <Metric
                category="analytics.chartStats"
                label={t`Last week, in full`}
                value={week?.lastWeek}
                valueOptions={{ unit: 'dollar' }}
              />
            </>
          )}
        </MetricsGrid>
      }
      action={<ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />}
    >
      <ChartFooter
        legendSets={legendSets}
        toggleOptions={VIEWS}
        activeToggleOption={view}
        onToggleChange={(_, next) => next && setView(next)}
        description={
          waiting
            ? t`Admin fees pools have earned but not yet sent to the DAO, across every chain. They join the weekly total once claimed.`
            : t`Next payout so far is the crvUSD already in the fee distributor for the coming payout. The bars show fees the DAO has collected since the week started, by source: admin fees from pools on each chain and interest from each crvUSD mint market. Collected fees are converted to crvUSD in batches, so they reach the payout later.`
        }
      />
    </EChartsCard>
  )
}
