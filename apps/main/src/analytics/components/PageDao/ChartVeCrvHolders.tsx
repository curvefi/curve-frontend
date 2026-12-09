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
import { boxLegend, OTHER_LABEL, periodStart } from '@/analytics/features/charts/series'
import type { Period } from '@/analytics/features/charts/types'
import { useStatsVecrvQuery } from '@/dao/entities/stats-vecrv'
import { useVeCrvHoldersQuery } from '@/dao/entities/vecrv-holders'
import { formatHolderName } from '@/dao/utils'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { constQ } from '@ui/features/queries/util'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { PROPOSAL_MIN_VECRV, useLockedShare } from './queries'

const VIEWS = [t`Now`, t`Over time`] as const
const SHARE = t`% of veCRV`
const LOCKED = t`% of circulating CRV locked`
const TOP = 7
const PERIODS = ['3m', '6m', '1y'] as const satisfies Period[]

/** Who holds veCRV now, and how much of circulating CRV is locked over time */
export function ChartVeCrvHolders() {
  const [view, setView] = useState<(typeof VIEWS)[number]>(VIEWS[0])
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const holders = useVeCrvHoldersQuery({})
  const stats = useStatsVecrvQuery({})
  const locked = useLockedShare({})
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('1y')
  const lockedRows = useMemo(() => {
    const since = periodStart(period)
    return (locked.data ?? []).filter(x => x.time >= since)
  }, [locked.data, period])
  const overTime = view === VIEWS[1]
  const loading = holders.isFetching || locked.isFetching

  const theme = useTheme()
  const palette = createPalette({ theme })

  const shares = useMemo(() => {
    const sorted = (holders.data ?? []).toSorted((a, b) => Number(b.weightRatio) - Number(a.weightRatio))
    const others = sorted.slice(TOP).reduce((a, h) => a + Number(h.weightRatio), 0)
    return [
      ...sorted.slice(0, TOP).map(h => ({ label: formatHolderName(h.user), share: Number(h.weightRatio) })),
      { label: OTHER_LABEL, share: others },
    ]
  }, [holders.data])

  const legendSets = useMemo(() => boxLegend([overTime ? LOCKED : SHARE], palette.colors), [overTime, palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'percent.value')),
          xAxis: overTime
            ? { data: lockedRows.map(x => timeToCategory(x.time)) }
            : { ...BAR_X_AXIS, data: shares.map(x => x.label) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'percent.value') } },
          series: overTime
            ? [{ name: LOCKED, type: 'line', data: lockedRows.map(x => x.lockedPct) }]
            : [{ name: SHARE, type: 'bar', data: shares.map(x => x.share) }],
        },
        palette,
      }),
    [legendSets, overTime, lockedRows, shares, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={overTime ? locked.dataUpdatedAt : holders.dataUpdatedAt}
      title={t`Who holds veCRV`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Total veCRV`}
            value={maybe(stats.data, x => Number(x.totalVeCrv))}
            valueOptions={{ abbreviate: true }}
            notional={constQ(
              maybe(stats.data, x => t`from ${formatNumber(Number(x.totalLockedCrv), 'token.compact')} CRV locked`) ??
                null,
            )}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Top 3 share`}
            value={shares.slice(0, 3).reduce((a, x) => a + x.share, 0) || undefined}
            valueOptions={{ unit: 'percentage' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Can create a proposal`}
            value={holders.data?.filter(h => Number(h.weight) >= PROPOSAL_MIN_VECRV).length}
            valueOptions={{}}
            labelTooltip={{ title: t`Holders with at least ${PROPOSAL_MIN_VECRV.toLocaleString()} veCRV` }}
          />
        </MetricsGrid>
      }
      action={
        <>
          {overTime && (
            <ChartSelect options={PERIODS} activeOption={period} setActiveOption={setPeriod} isLoading={loading} />
          )}
          <ButtonExport
            filename={overTime ? 'crv_locked_share' : 'vecrv_holder_share'}
            data={
              overTime
                ? { lockedPct: lockedRows.map(x => ({ time: x.time, value: x.lockedPct })) }
                : Object.fromEntries(shares.map(x => [x.label, [{ time: holders.dataUpdatedAt, value: x.share }]]))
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
          overTime
            ? t`Share of circulating CRV locked as veCRV, daily.`
            : t`Share of all veCRV by holder. Convex, Yearn and Stake DAO lock CRV on behalf of their users.`
        }
      />
    </EChartsCard>
  )
}
