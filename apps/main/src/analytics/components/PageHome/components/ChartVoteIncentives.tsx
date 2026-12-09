import { type ReactNode, useMemo } from 'react'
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
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { mapQuery } from '@ui/features/queries/util'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { ROUNDS, useVoteIncentives } from '../queries/useVoteIncentives.query'

const VOTIUM_LABEL = t`Votium`
const VOTEMARKET_LABEL = t`Votemarket`

/** USD of vote incentives paid for Curve gauge votes per two-week Votium round, Votium and Votemarket stacked */
export function ChartVoteIncentives({ toggle }: { toggle?: ReactNode }) {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const query = useVoteIncentives({})
  const { data, isFetching: loading, dataUpdatedAt } = query

  const theme = useTheme()
  const palette = createPalette({ theme })

  const rounds = useMemo(() => data?.rounds ?? [], [data])
  const legendSets = useMemo(() => boxLegend([VOTIUM_LABEL, VOTEMARKET_LABEL], palette.colors), [palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { ...BAR_X_AXIS, data: rounds.map(x => timeToCategory(x.time)) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: [
            { name: VOTIUM_LABEL, type: 'bar', stack: 'total', data: rounds.map(x => x.votium) },
            { name: VOTEMARKET_LABEL, type: 'bar', stack: 'total', data: rounds.map(x => x.votemarket) },
          ],
        },
        palette,
      }),
    [legendSets, rounds, palette],
  )

  return (
    <EChartsCard
      source="Votium contract on Ethereum, priced by DefiLlama; Stake DAO"
      updatedAt={dataUpdatedAt}
      title={t`Vote incentives for Curve gauges`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Last round`}
            value={mapQuery(query, d => (d.rounds.at(-1)?.votium ?? 0) + (d.rounds.at(-1)?.votemarket ?? 0))}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Votemarket, all time`}
            value={mapQuery(query, d => d.votemarketLifetimeUsd)}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
      }
      action={
        <>
          {toggle}
          <ButtonExport
            filename="vote_incentives"
            data={{
              votium: rounds.map(x => ({ time: x.time, value: x.votium })),
              votemarket: rounds.map(x => ({ time: x.time, value: x.votemarket })),
            }}
            fullscreen={fullscreen}
          />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`What protocols paid vlCVX and veCRV voters to vote for their Curve gauges, per two-week round, over the last ${ROUNDS} rounds. Votium is read from its Ethereum contract and priced with DefiLlama; Votemarket comes from Stake DAO's published data.`}
      />
    </EChartsCard>
  )
}
