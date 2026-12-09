import { useMemo, useState } from 'react'
import { ChartSizeContext } from '@/analytics/features/charts/components/EChartsCard'
import { ActionLink } from '@/analytics/features/charts/components/LinkListCard'
import { useStatsVecrvQuery } from '@/dao/entities/stats-vecrv'
import { useVeCrvFeesQuery } from '@/dao/entities/vecrv-fees'
import { useVeCrvHoldersQuery } from '@/dao/entities/vecrv-holders'
import { daoPages } from '@evm-ui/shared/routes'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import { formatDate } from '@primitives/date.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { constQ } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { ChartVoteIncentives } from '../PageHome/components/ChartVoteIncentives'
import { LiquidLockersCard } from '../PageHome/components/EarnCards'
import { useVoteIncentives } from '../PageHome/queries/useVoteIncentives.query'
import { ChartGaugeMovers } from './ChartGaugeMovers'
import { ChartLocks } from './ChartLocks'
import { ChartVeCrvHolders } from './ChartVeCrvHolders'
import { ChartVeCrvRewards } from './ChartVeCrvRewards'
import { ChartWeekFees } from './ChartWeekFees'
import { HoldersTable } from './HoldersTable'
import { recentWeeklyIncentives, useLockedShare, useVeCrvUsd, WEEK_MS, weeklyToApr } from './queries'

const { Spacing } = SizesAndSpaces
const AVERAGE_WEEKS = 4

/** Analytics › DAO: what veCRV pays, who holds it and how locks move. Reads the Governance data, changes none of it. */
export const PageDao = () => {
  const veCrvUsd = useVeCrvUsd()
  const fees = useVeCrvFeesQuery({ weeks: AVERAGE_WEEKS + 2 })
  const holders = useVeCrvHoldersQuery({})
  const locked = useLockedShare({})
  const stats = useStatsVecrvQuery({})
  const incentives = useVoteIncentives({})
  const [now] = useState(Date.now)

  const { lastPaid, nextPayout, apr, aprAvg } = useMemo(() => {
    const sorted = (fees.data ?? []).toSorted((a, b) => b.timestamp - a.timestamp)
    const paid = sorted.filter(x => x.timestamp <= now)
    const toApr = (x: (typeof paid)[number]) =>
      veCrvUsd.data ? weeklyToApr(Number(x.feesUsd), veCrvUsd.data) : undefined
    const recent = paid.slice(0, AVERAGE_WEEKS).map(toApr)
    return {
      lastPaid: paid[0],
      nextPayout: sorted.find(x => x.timestamp > now)?.timestamp ?? (paid[0] && paid[0].timestamp + WEEK_MS),
      apr: paid[0] && toApr(paid[0]),
      aprAvg:
        recent.every(x => x != null) && recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : undefined,
    }
  }, [fees.data, veCrvUsd.data, now])

  const weeklyBribes = maybe(incentives.data, ({ rounds }) => recentWeeklyIncentives(rounds, now))
  const aprWithIncentives =
    aprAvg != null && weeklyBribes != null && veCrvUsd.data
      ? aprAvg + weeklyToApr(weeklyBribes, veCrvUsd.data)
      : undefined
  // A 4-year lock gives 1 veCRV per CRV and decays linearly, so veCRV / CRV locked is the average time left, in max locks.
  const avgLockYears = maybe(
    stats.data,
    ({ totalVeCrv, totalLockedCrv }) => (4 * Number(totalVeCrv)) / Number(totalLockedCrv),
  )
  const yearlyPerVeCrv =
    aprWithIncentives != null && veCrvUsd.data && stats.data
      ? (aprWithIncentives / 100) * (veCrvUsd.data / Number(stats.data.totalVeCrv))
      : undefined

  return (
    <Grid
      container
      spacing={Spacing.md}
      columns={{ mobile: 6, desktop: 12 }}
      sx={{ marginInline: Spacing.md, marginBlock: Spacing.md }}
      data-testid="analytics-dao"
    >
      <Grid size={{ mobile: 6, desktop: 12 }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md, flexWrap: 'wrap' }}
        >
          <MetricsGrid>
            <Metric
              category="analytics.pageStats"
              label={t`veCRV APR`}
              value={apr}
              valueOptions={{ unit: 'percentage' }}
              notional={constQ(maybe(aprAvg, avg => `${formatNumber(avg, 'percent.value')} ${t`4-week avg`}`) ?? null)}
            />
            <Metric
              category="analytics.pageStats"
              label={t`APR with vote incentives`}
              value={aprWithIncentives}
              valueOptions={{ unit: 'percentage' }}
              labelTooltip={{
                title: t`4-week average of fees plus Votium and Votemarket incentives, spread over all veCRV.`,
              }}
              notional={constQ(maybe(yearlyPerVeCrv, usd => t`$${usd.toFixed(3)} a year per veCRV`) ?? null)}
            />
            <Metric
              category="analytics.pageStats"
              label={t`Fees distributed, last week`}
              value={lastPaid && Number(lastPaid.feesUsd)}
              valueOptions={{ unit: 'dollar' }}
              notional={constQ(maybe(nextPayout, time => t`Next: ${formatDate(time)}`) ?? null)}
            />
            <Metric
              category="analytics.pageStats"
              label={t`CRV locked`}
              value={locked.data?.at(-1)?.lockedPct}
              valueOptions={{ unit: 'percentage' }}
              notional={constQ(
                maybe(
                  stats.data,
                  ({ lockedPercentage }) =>
                    t`of circulating CRV · ${formatNumber(Number(lockedPercentage), 'percent.value')} of all CRV`,
                ) ?? t`of circulating CRV`,
              )}
            />
            <Metric
              category="analytics.pageStats"
              label={t`Average lock`}
              value={avgLockYears}
              valueOptions={{ decimals: 1 }}
              notional={constQ(t`years left, of 4 max`)}
            />
            <Metric
              category="analytics.pageStats"
              label={t`veCRV holders`}
              value={holders.data?.length}
              valueOptions={{}}
            />
          </MetricsGrid>
          <ActionLink label={t`Lock CRV`} href={daoPages.veCrv()} />
        </Stack>
      </Grid>
      <Grid size={{ mobile: 6, desktop: 12 }}>
        <ChartSizeContext value="lg">
          <ChartVeCrvRewards />
        </ChartSizeContext>
      </Grid>
      <Grid size={{ mobile: 6, desktop: 12 }}>
        <ChartWeekFees />
      </Grid>
      {/* Bribes and liquid lockers are the other half of what veCRV earns, so they sit with the fees */}
      <Grid size={6}>
        <ChartVoteIncentives />
      </Grid>
      <Grid size={6}>
        <LiquidLockersCard />
      </Grid>
      <Grid size={6}>
        <ChartVeCrvHolders />
      </Grid>
      <Grid size={6}>
        <ChartLocks />
      </Grid>
      <Grid size={{ mobile: 6, desktop: 12 }}>
        <ChartGaugeMovers />
      </Grid>
      <Grid size={{ mobile: 6, desktop: 12 }}>
        <HoldersTable />
      </Grid>
      <Grid size={{ mobile: 6, desktop: 12 }}>
        <ActionLink label={t`Lock CRV`} href={daoPages.veCrv()} />
      </Grid>
    </Grid>
  )
}
