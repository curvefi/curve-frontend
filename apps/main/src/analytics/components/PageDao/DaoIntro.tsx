import { useMemo, useState } from 'react'
import {
  Headline,
  InsightCard,
  InsightCards,
  InsightMetric,
  Live,
} from '@/analytics/features/charts/components/InsightCards'
import { useStatsVecrvQuery } from '@/dao/entities/stats-vecrv'
import { useVeCrvFeesQuery } from '@/dao/entities/vecrv-fees'
import { daoPages } from '@evm-ui/shared/routes'
import { MAINNET_CRV_ADDRESS } from '@evm-ui/utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import { TokenIcon } from '@ui/components/TokenIcon'
import { LockClosedIcon } from '@ui/icons/LockClosedIcon'
import { RewardsIcon } from '@ui/icons/RewardsIcon'
import { t } from '@ui/lib/i18n'
import { ROUNDS, useVoteIncentives } from '../PageHome/queries/useVoteIncentives.query'
import { recentWeeklyIncentives, useLockedShare, useVeCrvPayouts, useVeCrvUsd, WEEK_MS, weeklyToApr } from './queries'

/** Enough payouts to cover every vote incentive round. */
const TREND_WEEKS = 2 * ROUNDS

export const DaoHeadline = () => {
  const { data } = useVeCrvFeesQuery({})
  const [now] = useState(Date.now)
  const paid = data?.filter(x => x.timestamp <= now).reduce((sum, x) => sum + Number(x.feesUsd), 0)
  return (
    <Headline>
      {t`veCRV holders have been paid`} <Live value={paid} /> {t`in fees since 2020.`}
    </Headline>
  )
}

/** The three reasons to lock CRV: a share of the fees, pay for your vote, and how many others already did. */
export const DaoCards = () => {
  const payouts = useVeCrvPayouts({ weeks: TREND_WEEKS })
  const veCrvUsd = useVeCrvUsd()
  const incentives = useVoteIncentives({})
  const locked = useLockedShare({})
  const stats = useStatsVecrvQuery({})
  const [now] = useState(Date.now)

  const weeklyBribes = maybe(incentives.data, ({ rounds }) => recentWeeklyIncentives(rounds, now))
  // Fees and incentives as they stood when each round ended; the last point is today's number.
  const withIncentives = useMemo(() => {
    const rounds = incentives.data?.rounds ?? []
    const ends = rounds.map(r => r.time + 2 * WEEK_MS).filter(end => end <= now)
    return ends.flatMap((end, i) => {
      const at = i === ends.length - 1 ? now : end
      const fees = payouts.aprs.findLast(x => x.time <= at)?.apr
      const bribes = recentWeeklyIncentives(rounds, at)
      return fees != null && bribes != null && veCrvUsd.data ? [fees + weeklyToApr(bribes, veCrvUsd.data)] : []
    })
  }, [incentives.data, payouts.aprs, veCrvUsd.data, now])
  const yearlyPerVeCrv = maybe(withIncentives.at(-1), apr =>
    maybe(veCrvUsd.data, usd => maybe(stats.data, x => (apr / 100) * (usd / Number(x.totalVeCrv)))),
  )
  // A 4-year lock gives 1 veCRV per CRV and decays linearly, so veCRV / CRV locked is the average time left, in max locks.
  const avgLockYears = maybe(stats.data, x => (4 * Number(x.totalVeCrv)) / Number(x.totalLockedCrv))

  return (
    <InsightCards>
      <InsightCard
        name={t`Earn fees`}
        icon={<TokenIcon blockchainId="ethereum" token={{ address: MAINNET_CRV_ADDRESS }} size="mui-md" />}
        trend={payouts.aprs.map(x => x.apr)}
        trendLabel={t`APR, ${TREND_WEEKS} weeks`}
        action={t`Lock CRV`}
        href={daoPages.veCrv()}
      >
        <InsightMetric
          label={t`veCRV APR, 4-week avg`}
          value={payouts.apr}
          unit="percentage"
          labelTooltip={{ title: t`The last 4 weekly payouts as a yearly rate on today's veCRV value.` }}
        />
        <InsightMetric label={t`Fees this week, so far`} value={payouts.next && Number(payouts.next.feesUsd)} />
      </InsightCard>
      <InsightCard
        name={t`Earn vote incentives`}
        icon={<RewardsIcon color="primary" />}
        trend={withIncentives}
        trendLabel={t`APR, ${2 * withIncentives.length} weeks`}
        action={t`Vote on gauges`}
        href={daoPages.gauges()}
      >
        <InsightMetric
          label={t`APR with incentives`}
          value={withIncentives.at(-1)}
          unit="percentage"
          labelTooltip={{
            title: t`4-week average of fees plus Votium and Votemarket incentives, spread over all veCRV: ${maybe(yearlyPerVeCrv, usd => `$${usd.toFixed(3)}`) ?? '–'} a year per veCRV. You only earn incentives if you vote for the gauges that offer them.`,
          }}
        />
        <InsightMetric label={t`Incentives per week`} value={weeklyBribes} />
      </InsightCard>
      <InsightCard
        name={t`Join the lockers`}
        icon={<LockClosedIcon color="primary" />}
        trend={(locked.data ?? []).map(x => x.lockedPct)}
        trendLabel={t`CRV locked, 1 year`}
        action={t`Lock CRV`}
        href={daoPages.veCrv()}
      >
        <InsightMetric
          label={t`Circulating CRV locked`}
          value={locked.data?.at(-1)?.lockedPct}
          unit="percentage"
          labelTooltip={{
            title: t`${formatNumber(
              maybe(stats.data, x => Number(x.lockedPercentage)),
              'percent.value',
            )} of all CRV, including CRV that isn't circulating yet.`,
          }}
        />
        <InsightMetric
          label={t`Average lock left`}
          value={avgLockYears}
          unit={{ symbol: t` years`, position: 'suffix' }}
          labelTooltip={{ title: t`A lock can last 4 years at most.` }}
        />
      </InsightCard>
    </InsightCards>
  )
}
