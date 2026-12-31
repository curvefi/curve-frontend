import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const debtTooltip = () => ({
  title: t`Debt`,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={t`What you owe, interest included.`} />
    </TooltipWrapper>
  ),
})
