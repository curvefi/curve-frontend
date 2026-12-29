import type { ComponentProps } from 'react'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { Form } from '@ui/features/forms/components/Form'
import { FormTokenInput } from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { FormButton } from '@ui/features/forms/FormButton'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { PoolFormProps } from '@ui/features/pool-forms/pool-form.types'
import { PoolTokenSelector } from '@ui/features/pool-forms/PoolTokenSelector'
import type { QueryProp } from '@ui/features/queries/util'
import { LlamaIcon } from '@ui/icons/LlamaIcon'
import { decimalMultiply } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { UnstakeCheckbox } from './UnstakeCheckbox'
import type { OneCoinWithdrawComputed, OneCoinWithdrawValues } from './withdraw-form.utils'
import { WrappedWithdrawCheckbox } from './WrappedWithdrawCheckbox'

const AMOUNT_RELATED_FIELDS = [
  'decimals',
  'poolReserve',
  'expectedLp',
  'quotedAmount',
  'maxLpAmount',
  'supply',
  'seedLock',
] satisfies (keyof OneCoinWithdrawComputed)[]

export const OneCoinWithdrawForm = ({
  form,
  tokens,
  index,
  max,
  onMax,
  onCoinChange,
  onAmountChange,
  onSubmit,
  footer,
  wallet,
  isPending,
  isLoading,
  inputDisabled,
  error,
  userAddress,
  wrapped,
  hasStaked,
  unstakeAmount,
}: PoolFormProps & {
  form: ValidatedForm<OneCoinWithdrawValues, object, OneCoinWithdrawComputed>
  hasStaked: boolean
  unstakeAmount?: Decimal
  wrapped?: Omit<ComponentProps<typeof WrappedWithdrawCheckbox>, 'disabled'>
  index: number
  max: QueryProp<Decimal>
  onMax: () => void
  inputDisabled: boolean
  onCoinChange: (index: number) => void
  onAmountChange: (amount: Decimal | undefined) => void
}) => {
  const token = tokens?.[index]
  return (
    <Form onSubmit={onSubmit} footer={footer}>
      <FormTokenInput
        form={form}
        name="amount"
        relatedFields={AMOUNT_RELATED_FIELDS}
        max={{ balance: max, onMax }}
        validationError={token?.error}
        label={t`Expected amount to withdraw`}
        testId={`pool-token-input-${token?.data?.address}`}
        inputBalanceUsd={maybes([form.values.amount, token?.data?.usdRate], decimalMultiply)}
        walletBalance={{
          balance: max,
          symbol: token?.data?.symbol,
          prefix: LlamaIcon,
          tooltip: t`Maximum withdrawable`,
        }}
        onBalance={onAmountChange}
        disabled={inputDisabled}
        tokenSelector={
          <PoolTokenSelector
            tokens={tokens}
            selectedIndex={index}
            onToken={onCoinChange}
            disabled={isPending}
            label={t`Withdrawal token`}
            testId="withdraw-token-select"
          />
        }
      />
      {wrapped && <WrappedWithdrawCheckbox {...wrapped} disabled={isPending} />}
      {(hasStaked || form.values.unstake) && (
        <UnstakeCheckbox
          checked={form.values.unstake}
          unstakeAmount={unstakeAmount}
          onChange={unstake => form.update({ unstake }, { mode: 'immediate' })}
          disabled={isPending}
        />
      )}
      <FormButton
        {...wallet}
        pending={isPending}
        loading={isLoading}
        disabled={form.isDisabled}
        label={[unstakeAmount && t`Unstake`, t`Withdraw`]}
        testId="pool-withdraw-submit"
        connectWalletTestId="pool-withdraw-connect-wallet"
      />
      <FormAlerts
        error={error}
        formErrors={form.formState.visibleErrors}
        handledErrors={['amount', ...AMOUNT_RELATED_FIELDS]}
        userAddress={userAddress}
      />
    </Form>
  )
}
