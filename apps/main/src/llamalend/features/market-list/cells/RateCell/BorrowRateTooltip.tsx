import { useMarketRateHistory } from '@/llamalend/features/market-list/hooks/useMarketRateHistory'
import { useFilteredRewards } from '@/llamalend/hooks/useFilteredRewards'
import { borrowAprCellTooltip } from '@/llamalend/tooltips/BorrowAprTooltip'
import { MarketRateType } from '@evm-ui/types/market'
import { AVERAGE_CATEGORIES, AverageCategory } from '@evm-ui/utils'
import { Tooltip } from '@ui/components/Tooltip'
import { useSwitch } from '@ui/hooks/useSwitch'
import { RateTooltipProps } from './RateCell'

const RATE_CATEGORY: AverageCategory = 'llamalend.marketList.rate'

export const BorrowRateTooltip = ({ market, children, isNetRate }: RateTooltipProps) => {
  const [open, onOpen, onClose] = useSwitch(false)
  const { period } = AVERAGE_CATEGORIES[RATE_CATEGORY]
  const {
    averageRate: averageApr,
    averageTotalBorrowRate: totalAverageBorrowApr,
    isLoading,
  } = useMarketRateHistory(market, { type: MarketRateType.Borrow, category: RATE_CATEGORY }, open) // todo: `error` is ignored
  const {
    rewards,
    type: marketType,
    rates: { borrowApr, borrowTotalApr: totalBorrowApr },
    collateralYields,
    assets: {
      collateral: { symbol: collateralSymbol },
    },
  } = market
  const poolRewards = useFilteredRewards(rewards, marketType, MarketRateType.Borrow)

  return (
    <Tooltip
      clickable
      open={open}
      onOpen={onOpen}
      onClose={onClose}
      {...borrowAprCellTooltip(
        {
          borrowApr,
          averageApr,
          totalBorrowApr,
          totalAverageBorrowApr,
          extraRewards: poolRewards,
          collateralYields,
          periodLabel: period,
          collateralSymbol,
          isLoading,
        },
        isNetRate,
      )}
      placement="top"
      mobileDrawer
    >
      {children}
    </Tooltip>
  )
}
