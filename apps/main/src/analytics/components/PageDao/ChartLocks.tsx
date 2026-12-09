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
import { boxLegend } from '@/analytics/features/charts/series'
import { DAYS, type Period } from '@/analytics/features/charts/types'
import { useVeCrvHoldersQuery } from '@/dao/entities/vecrv-holders'
import { useVeCrvLocksQuery } from '@/dao/entities/vecrv-locks'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'

const VIEWS = [t`Net locks`, t`Cumulative`, t`Unlock schedule`] as const
const PERIODS = ['3m', '6m', '1y'] as const satisfies Period[]
const MONTHS = 12
const DAY_MS = 86_400_000
const NET = t`Net locked`
const CUMULATIVE = t`Cumulative`
const UNLOCKING = t`CRV unlocking`

const crv = (value: number) => formatNumber(value, { abbreviate: true, unit: { symbol: ' CRV', position: 'suffix' } })

const monthKey = (time: number) => new Date(time).toISOString().slice(0, 7)

/** Daily net CRV locked into veCRV, or how much CRV unlocks each month ahead */
export function ChartLocks() {
  const [view, setView] = useState<(typeof VIEWS)[number]>(VIEWS[0])
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('6m')
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const [now] = useState(Date.now)
  const locks = useVeCrvLocksQuery({ days: DAYS[period] })
  const holders = useVeCrvHoldersQuery({})
  const schedule = view === VIEWS[2]
  const cumulativeView = view === VIEWS[1]
  const loading = locks.isFetching || holders.isFetching

  const theme = useTheme()
  const palette = createPalette({ theme })

  const daily = useMemo(() => {
    const sorted = (locks.data ?? [])
      .toSorted((a, b) => a.day - b.day)
      .map(x => ({ time: x.day, net: Number(x.amount) }))
    const cumulative = sorted.reduce<number[]>((acc, x) => [...acc, (acc.at(-1) ?? 0) + x.net], [])
    return sorted.map((x, i) => ({ ...x, cumulative: cumulative[i] }))
  }, [locks.data])

  const unlocks = useMemo(() => {
    const months = Array.from({ length: MONTHS }, (_, i) => {
      const d = new Date(now)
      return monthKey(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1))
    })
    const byMonth = new Map(months.map(m => [m, 0]))
    ;(holders.data ?? []).forEach(h => {
      const key = h.unlockTime && h.unlockTime > now ? monthKey(h.unlockTime) : undefined
      if (key && byMonth.has(key)) byMonth.set(key, byMonth.get(key)! + Number(h.locked))
    })
    const next30d = (holders.data ?? [])
      .filter(h => h.unlockTime && h.unlockTime > now && h.unlockTime <= now + 30 * DAY_MS)
      .reduce((a, h) => a + Number(h.locked), 0)
    return { months: [...byMonth], next30d }
  }, [holders.data, now])

  const keys = useMemo(() => [schedule ? UNLOCKING : cumulativeView ? CUMULATIVE : NET], [schedule, cumulativeView])
  const legendSets = useMemo(() => boxLegend(keys, palette.colors), [keys, palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(crv),
          xAxis: {
            ...BAR_X_AXIS,
            data: schedule ? unlocks.months.map(([m]) => m) : daily.map(x => timeToCategory(x.time)),
          },
          yAxis: { axisLabel: { formatter: crv } },
          series: schedule
            ? [{ name: UNLOCKING, type: 'bar', data: unlocks.months.map(([, v]) => v) }]
            : cumulativeView
              ? [{ name: CUMULATIVE, type: 'line', data: daily.map(x => x.cumulative) }]
              : [{ name: NET, type: 'bar', data: daily.map(x => x.net) }],
        },
        palette,
      }),
    [legendSets, schedule, cumulativeView, unlocks, daily, palette],
  )

  const since30d = now - 30 * DAY_MS
  return (
    <EChartsCard
      source="Curve API"
      updatedAt={schedule ? holders.dataUpdatedAt : locks.dataUpdatedAt}
      title={t`Locks and unlocks`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Net locked, 30d`}
            value={locks.data ? daily.filter(x => x.time >= since30d).reduce((a, x) => a + x.net, 0) : undefined}
            valueOptions={{ unit: { symbol: ' CRV', position: 'suffix' } }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Unlocking, next 30d`}
            value={holders.data ? unlocks.next30d : undefined}
            valueOptions={{ unit: { symbol: ' CRV', position: 'suffix' } }}
          />
        </MetricsGrid>
      }
      action={
        <>
          {!schedule && (
            <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          )}
          <ButtonExport
            filename={schedule ? 'crv_unlock_schedule' : 'vecrv_locks'}
            data={
              schedule
                ? { unlocking: unlocks.months.map(([m, value]) => ({ time: Date.parse(`${m}-01`), value })) }
                : {
                    net: daily.map(x => ({ time: x.time, value: x.net })),
                    cumulative: daily.map(x => ({ time: x.time, value: x.cumulative })),
                  }
            }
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
          schedule
            ? t`CRV whose veCRV lock ends in each of the next 12 months. Holders often relock, so not all of it will be sold or withdrawn.`
            : cumulativeView
              ? t`Running total of CRV locked minus CRV withdrawn over the period.`
              : t`CRV locked minus CRV withdrawn each day.`
        }
      />
    </EChartsCard>
  )
}
