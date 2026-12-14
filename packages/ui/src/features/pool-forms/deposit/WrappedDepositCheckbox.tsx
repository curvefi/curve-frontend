import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { t } from '@ui/lib/i18n'
import type { PoolDepositValues } from '../pool-form.utils'

export const WrappedDepositCheckbox = ({
  form: {
    values: { isWrapped },
    update,
  },
  disabled,
}: {
  form: Pick<ValidatedForm<PoolDepositValues>, 'values' | 'update'>
  disabled: boolean
}) => (
  <CheckboxField
    label={t`Deposit Wrapped`}
    checked={isWrapped}
    disabled={disabled}
    testIdPrefix="pool-deposit-wrapped"
    onChange={({ target: { checked } }) => update({ isWrapped: checked, isBalanced: false }, { mode: 'immediate' })}
  />
)
