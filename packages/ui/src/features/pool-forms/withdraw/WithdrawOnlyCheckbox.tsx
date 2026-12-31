import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { t } from '@ui/lib/i18n'

export const WithdrawOnlyCheckbox = ({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean
  disabled: boolean
  onChange: (withdrawOnly: boolean) => void
}) => (
  <CheckboxField
    label={t`Withdraw only`}
    checked={checked}
    disabled={disabled}
    onChange={({ target }) => onChange(target.checked)}
    testIdPrefix="pool-withdraw-unstake"
  />
)
