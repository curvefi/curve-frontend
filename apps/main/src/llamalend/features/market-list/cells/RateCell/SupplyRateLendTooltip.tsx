import { SUPPLY_RATE_TITLE } from '@/llamalend/constants'
import { useFilteredRewards } from '@/llamalend/hooks/useFilteredRewards'
import { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { formatSupplyExtraIncentives, getSupplyCampaigns } from '@/llamalend/rates.utils'
import { SupplyApyRows } from '@/llamalend/tooltips/SupplyApyTooltip'
import { MarketRateType } from '@evm-ui/types/market'
import { AVERAGE_CATEGORIES } from '@evm-ui/utils'
import { Tooltip } from '@ui/components/Tooltip'
import { TooltipWrapper } from '@ui/components/TooltipComponents'
import { useSwitch } from '@ui/hooks/useSwitch'
import { decimal } from '@ui/lib/decimal'
import { aprToApy } from '@ui/lib/rates.utils'
import { useMarketRateHistory } from '../../hooks/useMarketRateHistory'
import { getUserSupplyApyMetrics } from '../../user-position.utils'
import { RateTooltipProps } from './RateCell'

const rateType = MarketRateType.Supply
const AVERAGE_CATEGORY = 'llamalend.marketList.rate'

const PERIOD_LABEL = AVERAGE_CATEGORIES[AVERAGE_CATEGORY].period
const LendRateTooltipContent = ({ market, isOpen }: { market: LlamaMarket; isOpen: boolean }) => {
  const { minBoostedAprAverage, maxBoostedAprAverage, averageRate, isLoading } = useMarketRateHistory(
    market,
    { type: rateType, category: AVERAGE_CATEGORY },
    isOpen, // important: only call this when the tooltip is open
  ) // todo: `error` is ignored
  const {
    rates,
    rates: { lendTotalApyMinBoosted, lendApy, lendCrvAprUnboosted, lendCrvAprBoosted, lendTotalApyMaxBoosted },
    assets: { borrowed },
    rewards,
    type: marketType,
  } = market

  const poolRewards = useFilteredRewards(rewards, marketType, rateType)

  return (
    <TooltipWrapper>
      <SupplyApyRows
        {...{
          supplyApy: lendApy,
          averageSupplyApy: averageRate,
          periodLabel: PERIOD_LABEL,
          extraRewards: poolRewards,
          extraIncentives: formatSupplyExtraIncentives({
            incentives: rates.incentives.map(incentive => ({
              ...incentive,
              percentage: aprToApy(incentive.percentage, 'llamalend.rewards'),
            })),
            baseRate: aprToApy(lendCrvAprUnboosted, 'llamalend.rewards'),
          }),
          totalApy: lendTotalApyMinBoosted,
          totalAverageApy: minBoostedAprAverage,
          boost: {
            type: 'market',
            apy: aprToApy(lendCrvAprBoosted, 'llamalend.rewards'),
            totalApy: lendTotalApyMaxBoosted,
            totalAverageApy: maxBoostedAprAverage,
          },
          rebasingYieldApy: borrowed?.rebasingYield,
          isLoading,
        }}
      />
    </TooltipWrapper>
  )
}

const UserRateTooltipContent = ({ market, isOpen }: { market: LlamaMarket; isOpen: boolean }) => {
  const { averageRate, isLoading } = useMarketRateHistory(
    market,
    { type: rateType, category: AVERAGE_CATEGORY },
    isOpen, // important: only call this when the tooltip is open
  )
  const { supplyApy, userBoostApy, totalUserBoost } = getUserSupplyApyMetrics(market)
  const {
    rates,
    assets: { borrowed },
    rewards,
    lendingPosition,
  } = market
  return (
    <TooltipWrapper>
      <SupplyApyRows
        {...{
          supplyApy,
          averageSupplyApy: averageRate,
          periodLabel: PERIOD_LABEL,
          extraRewards: getSupplyCampaigns(rewards),
          extraIncentives: formatSupplyExtraIncentives({
            incentives: rates.incentives.map(incentive => ({
              ...incentive,
              percentage: aprToApy(incentive.percentage, 'llamalend.rewards'),
            })),
            userRate: userBoostApy,
            userBoost: decimal(lendingPosition?.boostMultiplier),
          }),
          totalApy: totalUserBoost,
          boost: { type: 'user', apy: userBoostApy, totalApy: totalUserBoost },
          rebasingYieldApy: borrowed?.rebasingYield,
          isLoading,
        }}
      />
    </TooltipWrapper>
  )
}

const SupplyRateTooltip = ({
  market,
  children,
  Content,
}: RateTooltipProps & { Content: typeof LendRateTooltipContent }) => {
  const [open, onOpen, onClose] = useSwitch(false)
  return (
    <Tooltip
      clickable
      title={SUPPLY_RATE_TITLE}
      body={<Content isOpen={open} market={market} />}
      placement="top"
      open={open}
      onOpen={onOpen}
      onClose={onClose}
      mobileDrawer
    >
      {children}
    </Tooltip>
  )
}

export const SupplyRateLendTooltip = (props: RateTooltipProps) => (
  <SupplyRateTooltip {...props} Content={LendRateTooltipContent} />
)

/** At the user's boost, or at the market's rates when the user has none */
export const UserSupplyRateTooltip = (props: RateTooltipProps) => (
  <SupplyRateTooltip
    {...props}
    Content={
      getUserSupplyApyMetrics(props.market).totalUserBoost == null ? LendRateTooltipContent : UserRateTooltipContent
    }
  />
)
