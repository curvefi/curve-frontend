import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

const MAX_LTV_TITLE = t`Max LTV`

const MaxLtvDescription = () => (
  <TooltipDescription text={t`Most you can borrow against your collateral, at the fewest bands (4).`} />
)

export const maxLtvTooltip = () => ({
  title: MAX_LTV_TITLE,
  body: (
    <TooltipWrapper>
      <MaxLtvDescription />
      <TooltipFormula formula={t`Max LTV ≈ 1 − loan discount − bands ÷ (2 × band width factor)`} />
    </TooltipWrapper>
  ),
})

export const maxLtvCellTooltip = () => ({
  title: MAX_LTV_TITLE,
  body: (
    <TooltipWrapper>
      <MaxLtvDescription />
    </TooltipWrapper>
  ),
})
