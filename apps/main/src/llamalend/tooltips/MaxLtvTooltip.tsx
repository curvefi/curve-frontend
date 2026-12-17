import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const MAX_LTV_TITLE = t`Max LTV`

export const MaxLtvTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription text={t`Most you can borrow against your collateral, at the fewest bands.`} />
    <TooltipFormula formula={t`Max LTV ≈ 1 − loan discount − bands ÷ (2 × band width factor)`} />
  </TooltipWrapper>
)

export const maxLtvTooltip = () => ({ title: MAX_LTV_TITLE, body: <MaxLtvTooltipContent /> })
