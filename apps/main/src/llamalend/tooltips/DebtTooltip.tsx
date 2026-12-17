import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const DEBT_TITLE = t`Debt`

/** The breakdown rows (borrowed net of repays, interest accrued) come with the debt breakdown follow-up */
export const DebtTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription text={t`What you owe, interest included.`} />
  </TooltipWrapper>
)

export const debtTooltip = () => ({ title: DEBT_TITLE, body: <DebtTooltipContent /> })
