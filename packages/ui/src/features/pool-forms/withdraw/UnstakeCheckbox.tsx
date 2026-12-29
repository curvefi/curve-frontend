import Typography from '@mui/material/Typography'
import type { Decimal } from '@primitives/decimal.utils'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'

export const UnstakeCheckbox = ({
  checked,
  disabled,
  unstakeAmount,
  onChange,
}: {
  checked: boolean
  disabled: boolean
  unstakeAmount: Decimal | undefined
  onChange: (unstake: boolean) => void
}) => (
  <CheckboxField
    label={t`Use staked LP tokens`}
    checked={checked}
    disabled={disabled}
    onChange={({ target }) => onChange(target.checked)}
    testIdPrefix="pool-withdraw-unstake"
    collapsible={
      unstakeAmount && (
        <Typography variant="bodySRegular">
          {t`Unstake ${formatToken(unstakeAmount, 'LP', 'balance')}, then confirm the withdrawal.`}
        </Typography>
      )
    }
  />
)
