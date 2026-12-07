import { SCRVUSD_YIELD_TITLE } from '@/llamalend/constants'
import { ScrvUsdYieldTooltipContent } from '@/llamalend/widgets/tooltips/ScrvUsdYieldTooltipContent'
import { Tooltip } from '@ui/components/Tooltip'
import type { RateTooltipProps } from './RateCell'

export const SupplyRateMintTooltip = ({ children }: RateTooltipProps) => (
  <Tooltip clickable title={SCRVUSD_YIELD_TITLE} body={<ScrvUsdYieldTooltipContent />} placement="top" mobileDrawer>
    {children}
  </Tooltip>
)
