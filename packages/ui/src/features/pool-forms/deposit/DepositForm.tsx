import type { ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import type { Decimal } from '@primitives/decimal.utils'
import type { Nullish } from '@primitives/objects.utils'
import { Form } from '@ui/features/forms/components/Form'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { FormButton } from '@ui/features/forms/FormButton'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { QueryProp } from '@ui/features/queries/util'
import type { GaugeStatus } from '@ui/lib/gauge-status'
import { t } from '@ui/lib/i18n'
import type { PoolFormProps } from '../pool-form.types'
import { allTokenFields, type PoolDepositComputed, type PoolDepositValues } from '../pool-form.utils'
import type { PoolTokenDisabled } from '../PoolTokenInputs'
import { WrappedDepositCheckbox } from './WrappedDepositCheckbox'

export type DepositFormProps = PoolFormProps & {
  form: ValidatedForm<PoolDepositValues, object, PoolDepositComputed>
  decimals: QueryProp<number[]>
  isSeed: QueryProp<boolean>
  reserves: QueryProp<Decimal[]>
  canDepositWrapped?: boolean | Nullish
  staking?: { checked: boolean; gaugeStatus: GaugeStatus | Nullish; onChange: (checked: boolean) => void }
  inputsDisabled: PoolTokenDisabled
  maxAmounts: QueryProp<Decimal>[] | undefined
}

export const DepositForm = ({
  form,
  tokens,
  onSubmit,
  isPending,
  isLoading,
  wallet,
  userAddress,
  error,
  footer,
  canDepositWrapped,
  staking,
  inputsDisabled,
  children,
}: DepositFormProps & { children: ReactNode }) => (
  <Form onSubmit={onSubmit} footer={footer}>
    {children}
    {canDepositWrapped && <WrappedDepositCheckbox form={form} disabled={isPending || inputsDisabled !== false} />}
    {staking && (
      <CheckboxField
        label={t`Deposit & stake`}
        checked={staking.checked}
        onChange={({ target }) => staking.onChange(target.checked)}
        disabled={isPending}
        testIdPrefix="pool-deposit-stake"
        collapsible={
          staking.gaugeStatus === 'inactive' && <Alert severity="warning">{t`This gauge is inactive.`}</Alert>
        }
      />
    )}
    <FormButton
      {...wallet}
      pending={isPending}
      loading={isLoading}
      disabled={form.isDisabled}
      label={[t`Deposit`, staking?.checked && t`stake`]}
      testId="pool-deposit-submit"
      connectWalletTestId="pool-deposit-connect-wallet"
    />
    <FormAlerts
      error={error}
      formErrors={form.formState.visibleErrors}
      handledErrors={allTokenFields(tokens?.length) ?? []}
      userAddress={userAddress}
    />
  </Form>
)
