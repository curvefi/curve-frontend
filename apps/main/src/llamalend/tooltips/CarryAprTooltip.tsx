import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const CARRY_APR_TITLE = t`Carry APR`

const CarryAprDescription = () => (
  <TooltipDescription
    text={t`≈ Yearly return on your equity after interest and incentives. The figure below is Carry APR ÷ y: how many times the collateral yield you earn.`}
  />
)

export const CarryAprTooltipContent = () => (
  <TooltipWrapper>
    <CarryAprDescription />
    <TooltipFormula
      formula={t`Carry APR = (C × y + X × yₓ − D × (B − I)) ÷ E`}
      terms={[
        { symbol: 'y, yₓ', label: t`yield APR of the collateral and of converted tokens` },
        { symbol: 'B', label: t`Borrow APR` },
        { symbol: 'I', label: t`borrow incentives APR` },
        { symbol: 'E', label: t`equity` },
      ]}
    />
  </TooltipWrapper>
)

export const carryAprTooltip = () => ({ title: CARRY_APR_TITLE, body: <CarryAprTooltipContent /> })

/** A table cell explains itself with its own values: the formula stays in the column header */
export const carryAprCellTooltip = () => ({
  title: CARRY_APR_TITLE,
  body: (
    <TooltipWrapper>
      <CarryAprDescription />
    </TooltipWrapper>
  ),
})
