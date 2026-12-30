import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const SupplyIncentivesTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`CRV at your boost, plus token incentives and campaigns, as if your whole deposit were staked.`}
    />
  </TooltipWrapper>
)
