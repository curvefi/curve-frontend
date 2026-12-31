import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const vaultSharesTooltip = () => ({
  title: t`Vault shares`,
  body: (
    <TooltipWrapper>
      <TooltipDescription
        text={t`Your shares of the vault. Their count stays the same while their value grows with interest.`}
      />
      <TooltipFormula formula={t`Value = shares × price per share`} />
    </TooltipWrapper>
  ),
})
