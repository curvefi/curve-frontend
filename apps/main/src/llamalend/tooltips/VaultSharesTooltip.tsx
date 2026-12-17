import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const VAULT_SHARES_TITLE = t`Vault shares`

export const VaultSharesTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`Your shares of the vault. Their count stays the same while their value grows with interest.`}
    />
    <TooltipFormula formula={t`Value = shares × price per share`} />
  </TooltipWrapper>
)

export const vaultSharesTooltip = () => ({ title: VAULT_SHARES_TITLE, body: <VaultSharesTooltipContent /> })
