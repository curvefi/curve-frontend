import type { ReactNode } from 'react'
import type { Decimal } from '@primitives/decimal.utils'
import type { Nullish } from '@primitives/objects.utils'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { FormButton } from '@ui/features/forms/FormButton'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import type { PoolFormProps } from '../pool-form.types'
import { allTokenFields, type PoolDepositComputed, type PoolDepositValues } from '../pool-form.utils'
import type { PoolTokenDisabled } from '../PoolTokenInputs'
import { WrappedDepositCheckbox } from './WrappedDepositCheckbox'

export type DepositFormProps<TComputed extends PoolDepositComputed> = Omit<
  PoolFormProps<PoolDepositValues>,
  'form' | 'formErrors' | 'isDisabled'
> & {
  form: ValidatedForm<PoolDepositValues, object, TComputed & PoolDepositComputed>
  decimals: QueryProp<number[]>
  isSeed: QueryProp<boolean>
  reserves: QueryProp<Decimal[]>
  canDepositWrapped?: boolean | Nullish
  inputsDisabled: PoolTokenDisabled
  maxAmounts: QueryProp<Decimal>[] | undefined
}

export const DepositForm = <TComputed extends PoolDepositComputed>({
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
  inputsDisabled,
  children,
}: DepositFormProps<TComputed> & { children: ReactNode }) => (
  <Form onSubmit={onSubmit} footer={footer}>
    {children}
    {canDepositWrapped && <WrappedDepositCheckbox form={form} disabled={isPending || inputsDisabled !== false} />}
    <FormButton
      {...wallet}
      pending={isPending}
      loading={isLoading}
      disabled={form.isDisabled}
      label={t`Deposit`}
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
