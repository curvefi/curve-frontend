import {
  Headline,
  InsightCard,
  InsightCards,
  InsightMetric,
  Live,
} from '@/analytics/features/charts/components/InsightCards'
import { useScrvUsdStatistics } from '@/llamalend/queries/scrvusd-statistics.query'
import { useScrvUsdYield } from '@/loan/entities/scrvusd-yield.query'
import { Pages } from '@evm-ui/shared/routes'
import { MAINNET_CRV_ADDRESS } from '@evm-ui/utils'
import Box from '@mui/material/Box'
import { maybe } from '@primitives/objects.utils'
import { TokenIcon } from '@ui/components/TokenIcon'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { LlamaIcon } from '@ui/icons/LlamaIcon'
import { t } from '@ui/lib/i18n'
import { CURVE_LOGO_URL } from '@ui/lib/resource.constants'
import { useVeCrvPayouts } from '../../PageDao/queries'
import { useChainFees } from '../queries/useChainFees.query'
import { useCrvUsdMarkets } from '../queries/useCrvUsdMarkets.query'
import { useCurveFees, useCurveVolumeAllTime } from '../queries/useCurveFees.query'
import { useCurveTvl } from '../queries/useCurveTvl.query'

const { IconSize } = SizesAndSpaces

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const ETHEREUM = { blockchainId: 'ethereum' }
const TREND_DAYS = 30
const TREND_WEEKS = 12

/** Curve's first pools went live in January 2020. */
const YEARS_LIVE = Math.floor((Date.now() - Date.UTC(2020, 0, 1)) / (365.25 * 86_400_000))

/** TVL across chains for the last `TREND_DAYS` days, oldest first. */
const useTvlTrend = () => {
  const { data } = useCurveTvl({})
  const since = data && Math.max(...data.map(x => x.time)) - TREND_DAYS * 86_400_000
  const byTime = new Map<number, number>()
  data?.filter(x => x.time >= since!).forEach(x => byTime.set(x.time, (byTime.get(x.time) ?? 0) + x.tvl))
  return [...byTime].toSorted(([a], [b]) => a - b).map(([, tvl]) => tvl)
}

/** The front door of Insights: one sentence that says what Curve is, in live numbers. */
export const OverviewHeadline = () => {
  const allVolume = useCurveVolumeAllTime({})
  const allFees = useCurveFees({})
  return (
    <Headline>
      {t`Curve has traded`} <Live value={allVolume.data} /> {t`in ${YEARS_LIVE} years and paid`}{' '}
      <Live value={allFees.data?.feesAllTime} /> {t`in fees.`}
    </Headline>
  )
}

/** DEX, Llamalend and DAO, each with the two numbers a would-be LP, saver, borrower or locker looks for. */
export const OverviewDoors = () => {
  const tvl = useTvlTrend()
  const fees = useChainFees({})
  const scrvUsd = useScrvUsdStatistics({})
  const scrvUsdYield = useScrvUsdYield({ timeOption: '1M' })
  const mint = useCrvUsdMarkets({})
  // Debt-weighted base rate of the mint markets, before collateral yield: what a new borrower typically pays.
  const borrowRate = maybe(mint.data, xs => {
    const debt = sum(xs.map(x => x.borrowedUsd))
    return debt ? sum(xs.map(x => x.borrowApr * x.borrowedUsd)) / debt : undefined
  })
  const payouts = useVeCrvPayouts({ weeks: TREND_WEEKS })
  return (
    <InsightCards>
      <InsightCard
        name={t`DEX`}
        icon={<Box component="img" src={CURVE_LOGO_URL} alt="" sx={{ width: IconSize.md, height: IconSize.md }} />}
        trend={tvl}
        trendLabel={t`TVL, ${TREND_DAYS} days`}
        action={t`Open DEX insights`}
        href={Pages.analytics.dex(ETHEREUM)}
      >
        <InsightMetric label={t`TVL`} value={tvl.at(-1)} />
        <InsightMetric label={t`Fees, 24h`} value={fees.data && sum(fees.data.map(x => x.totalDailyFeesUSD))} />
      </InsightCard>
      <InsightCard
        name={t`Llamalend`}
        icon={<LlamaIcon sx={{ width: IconSize.md, height: IconSize.md }} />}
        trend={(scrvUsdYield.data ?? [])
          .toSorted((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
          .map(x => x.apyProjected)}
        trendLabel={t`scrvUSD APY, ${TREND_DAYS} days`}
        action={t`Open Llamalend insights`}
        href={Pages.analytics.llamalend(ETHEREUM)}
      >
        <InsightMetric label={t`Save with scrvUSD`} value={scrvUsd.data?.apyProjected} unit="percentage" />
        <InsightMetric label={t`Borrow crvUSD at`} value={borrowRate} unit="percentage" />
      </InsightCard>
      <InsightCard
        name={t`DAO`}
        icon={<TokenIcon blockchainId="ethereum" token={{ address: MAINNET_CRV_ADDRESS }} size="mui-md" />}
        trend={payouts.aprs.map(x => x.apr)}
        trendLabel={t`APR, ${TREND_WEEKS} weeks`}
        action={t`Open DAO insights`}
        href={Pages.analytics.dao(ETHEREUM)}
      >
        <InsightMetric label={t`veCRV APR, 4-week avg`} value={payouts.apr} unit="percentage" />
        <InsightMetric label={t`Fees this week, so far`} value={payouts.next && Number(payouts.next.feesUsd)} />
      </InsightCard>
    </InsightCards>
  )
}
