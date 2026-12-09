import { useMemo, useState } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import {
  BAR_X_AXIS,
  createChartOptions,
  createPalette,
  createTooltip,
  timeToCategory,
} from '@/analytics/features/charts/options'
import { boxLegend, OTHER_LABEL } from '@/analytics/features/charts/series'
import { useVeCrvHoldersQuery } from '@/dao/entities/vecrv-holders'
import { formatHolderName } from '@/dao/utils'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useLockedShare } from './queries'

const VIEWS = [t`Now`, t`Over time`] as const
const SHARE = t`% of veCRV`
const LOCKED = t`% of circulating CRV locked`
const TOP = 7

/** Who holds veCRV now, and how much of circulating CRV is locked over time */
export function ChartVeCrvHolders() {
  const [view, setView] = useState<(typeof VIEWS)[number]>(VIEWS[0])
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const holders = useVeCrvHoldersQuery({})
  const locked = useLockedShare({})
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
            ? { data: (locked.data ?? []).map(x => timeToCategory(x.time)) }
            : { ...BAR_X_AXIS, data: shares.map(x => x.label) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'percent.value') } },
          series: overTime
            ? [{ name: LOCKED, type: 'line', data: (locked.data ?? []).map(x => x.lockedPct) }]
            : [{ name: SHARE, type: 'bar', data: shares.map(x => x.share) }],
        },
        palette,
      }),
    [legendSets, overTime, locked.data, shares, palette],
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
            label={t`Top 3 share`}
            value={shares.slice(0, 3).reduce((a, x) => a + x.share, 0) || undefined}
            valueOptions={{ unit: 'percentage' }}
          />
          <Metric category="analytics.chartStats" label={t`Holders`} value={holders.data?.length} valueOptions={{}} />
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
          overTime
            ? t`Share of circulating CRV locked as veCRV, daily over the last year.`
            : t`Share of all veCRV by holder. Convex, Yearn and Stake DAO lock CRV on behalf of their users.`
        }
      />
    </EChartsCard>
  )
}
