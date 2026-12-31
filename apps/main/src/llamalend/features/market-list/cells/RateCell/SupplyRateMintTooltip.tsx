import { scrvUsdYieldTooltip } from '@/llamalend/tooltips/ScrvUsdYieldTooltip'
import { Tooltip } from '@ui/components/Tooltip'
import type { RateTooltipProps } from './RateCell'

export const SupplyRateMintTooltip = ({ children }: RateTooltipProps) => (
  <Tooltip clickable {...scrvUsdYieldTooltip()} placement="top" mobileDrawer>
    {children}
  </Tooltip>
)
