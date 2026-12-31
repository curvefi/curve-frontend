import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const MAX_LEVERAGE_TITLE = t`Max leverage`

export const MaxLeverageTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`Highest leverage a new position can open at, with 4 bands and a swap at the oracle price. Swap fees, price impact and low liquidity reduce it.`}
    />
  </TooltipWrapper>
)

export const maxLeverageTooltip = () => ({ title: MAX_LEVERAGE_TITLE, body: <MaxLeverageTooltipContent /> })
