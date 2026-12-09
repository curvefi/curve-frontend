import {
  Headline,
  InsightCard,
  InsightCards,
  InsightMetric,
  Live,
} from '@/analytics/features/charts/components/InsightCards'
import { dexPages } from '@evm-ui/shared/routes'
import { ArrowsHorizontalIcon } from '@ui/icons/ArrowsHorizontalIcon'
import { CardStackPlusIcon } from '@ui/icons/CardStackPlusIcon'
import { YieldGrowth } from '@ui/icons/YieldGrowth'
import { t } from '@ui/lib/i18n'
import { useCurveDexVolume } from '../queries/useCurveDexVolume.query'
import { useDexLpFees } from '../queries/useCurveFees.query'
import { useCurveTvl } from '../queries/useCurveTvl.query'
import { usePoolCounts } from '../queries/usePoolCounts.query'
import { useTopPoolYields } from '../queries/useTopPoolYields.query'

const ETHEREUM = { blockchainId: 'ethereum' }
const TREND_DAYS = 30
const WEEK = 7

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** The 7-day total at the end of each of the last `TREND_DAYS` days, oldest first. */
const weeklyTotals = (days: number[]) =>
  days
    .map((_, i) => i + 1)
    .slice(WEEK - 1)
    .slice(-TREND_DAYS)
    .map(end => sum(days.slice(end - WEEK, end)))

export const DexHeadline = () => (
  <Headline>
    {t`Curve pools have paid liquidity providers`} <Live value={useDexLpFees({}).data?.allTime} /> {t`in fees.`}
  </Headline>
)

/** What a liquidity provider, a trader and a team with a token come to the DEX for. */
export const DexCards = () => {
  const lpFees = weeklyTotals(useDexLpFees({}).data?.days.map(x => x.fees) ?? [])
  const volume = weeklyTotals(useCurveDexVolume({}).data?.map(x => sum(Object.values(x.values))) ?? [])
  const { data: yields } = useTopPoolYields({})
  const { data: tvl } = useCurveTvl({})
  const { data: pools } = usePoolCounts({})
  const lastTvl = tvl && Math.max(...tvl.map(x => x.time))
  return (
    <InsightCards>
      <InsightCard
        name={t`Provide liquidity`}
        icon={<YieldGrowth color="primary" />}
        trend={lpFees}
        trendLabel={t`7-day LP fees, ${TREND_DAYS} days`}
        action={t`See all pools`}
        href={dexPages.pools(ETHEREUM)}
      >
        <InsightMetric label={t`Fees paid to LPs, 7d`} value={lpFees.at(-1)} />
        <InsightMetric
          label={t`Top pool APR`}
          value={yields?.[0]?.totalApr}
          unit="percentage"
          labelTooltip={{
            title: t`Fees from the last week, CRV at no boost and other incentives, for pools with over $1M. Yield Basis pools are left out: their fees go to its own depositors.`,
          }}
        />
      </InsightCard>
      <InsightCard
        name={t`Swap`}
        icon={<ArrowsHorizontalIcon color="primary" />}
        trend={volume}
        trendLabel={t`7-day volume, ${TREND_DAYS} days`}
        action={t`Swap tokens`}
        href={dexPages.swap(ETHEREUM)}
      >
        <InsightMetric label={t`Volume, 7d`} value={volume.at(-1)} />
        <InsightMetric
          label={t`Liquidity to trade against`}
          value={tvl && sum(tvl.filter(x => x.time === lastTvl).map(x => x.tvl))}
        />
      </InsightCard>
      <InsightCard
        name={t`Launch a pool`}
        icon={<CardStackPlusIcon color="primary" />}
        trend={pools?.created ?? []}
        trendLabel={t`New pools per 30 days, 1 year`}
        action={t`Create a pool`}
        href={dexPages.poolCreation(ETHEREUM)}
      >
        <InsightMetric label={t`New on Ethereum, 30d`} value={pools?.created.at(-1)} unit="none" />
        <InsightMetric label={t`Pools, all chains`} value={pools?.total} unit="none" />
      </InsightCard>
    </InsightCards>
  )
}
