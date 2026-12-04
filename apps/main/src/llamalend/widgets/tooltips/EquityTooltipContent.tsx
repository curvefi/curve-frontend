import { TooltipDescription, TooltipFooter, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const EquityTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`Collateral at the oracle price the protocol uses, plus converted borrowed tokens, minus debt. Borrowed tokens already in your wallet are not included.`}
    />
    <TooltipFooter>{t`Closing returns about this value at the market price, minus price impact.`}</TooltipFooter>
  </TooltipWrapper>
)
