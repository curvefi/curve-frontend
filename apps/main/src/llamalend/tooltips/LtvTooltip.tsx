import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const LTV_TITLE = t`LTV`

const LtvDescription = () => <TooltipDescription text={t`Debt as a share of collateral value.`} />

export const LtvTooltipContent = () => (
  <TooltipWrapper>
    <LtvDescription />
    <TooltipFormula formula={t`LTV = Debt ÷ Collateral value`} />
  </TooltipWrapper>
)

export const ltvTooltip = () => ({ title: LTV_TITLE, body: <LtvTooltipContent /> })

/** A table cell explains itself with its own values: the formula stays in the column header */
export const ltvCellTooltip = () => ({
  title: LTV_TITLE,
  body: (
    <TooltipWrapper>
      <LtvDescription />
    </TooltipWrapper>
  ),
})
