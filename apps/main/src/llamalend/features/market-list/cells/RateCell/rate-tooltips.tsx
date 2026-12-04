import type { FunctionComponent } from 'react'
import { SCRVUSD_YIELD_TITLE } from '@/llamalend/constants'
import { ScrvUsdYieldTooltipContent } from '@/llamalend/widgets/tooltips/ScrvUsdYieldTooltipContent'
import { MarketRateType, MarketType } from '@evm-ui/types/market'
import { Tooltip } from '@ui/components/Tooltip'
import { BorrowRateTooltip } from './BorrowRateTooltip'
import type { RateTooltipProps } from './RateCell'
import { SupplyRateLendTooltip } from './SupplyRateLendTooltip'

const SupplyRateMintTooltip = ({ children }: RateTooltipProps) => (
  <Tooltip clickable title={SCRVUSD_YIELD_TITLE} body={<ScrvUsdYieldTooltipContent />} placement="top" mobileDrawer>
    {children}
  </Tooltip>
)

export const TooltipComponents: Record<MarketRateType, Record<MarketType, FunctionComponent<RateTooltipProps>>> = {
  [MarketRateType.Supply]: { [MarketType.Lend]: SupplyRateLendTooltip, [MarketType.Mint]: SupplyRateMintTooltip },
  [MarketRateType.Borrow]: { [MarketType.Lend]: BorrowRateTooltip, [MarketType.Mint]: BorrowRateTooltip },
} as const
