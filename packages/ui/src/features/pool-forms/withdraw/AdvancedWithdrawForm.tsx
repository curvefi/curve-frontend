import type { Decimal } from '@primitives/decimal.utils'
import { notFalsyArray } from '@primitives/objects.utils'
import { Form } from '@ui/features/forms/components/Form'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { FormTokenInput } from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { FormButton } from '@ui/features/forms/FormButton'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { PoolFormProps } from '@ui/features/pool-forms/pool-form.types'
import { allTokenFields } from '@ui/features/pool-forms/pool-form.utils'
import { PoolTokenInputs } from '@ui/features/pool-forms/PoolTokenInputs'
import { type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { UnstakeCheckbox } from './UnstakeCheckbox'
import type { AdvancedWithdrawComputed, AdvancedWithdrawValues } from './withdraw-form.utils'
import { WrappedWithdrawCheckbox } from './WrappedWithdrawCheckbox'

const LP_AMOUNT_RELATED_FIELDS = [
  'maxLpAmount',
  'supply',
  'seedLock',
  'expectedLp',
] satisfies (keyof AdvancedWithdrawComputed)[]

export const AdvancedWithdrawForm = ({
  form,
  tokens,
  onSubmit,
  footer,
  wallet,
  isPending,
  isLoading,
  error,
  userAddress,
  lpAmountUsd,
  lpBalance,
  maxLpAmount,
  canBalance,
  onBalancedChange,
  onLpChange,
  onTokenChange,
  canWithdrawWrapped,
  canWithdrawUnbalanced,
  hasStaked,
  unstakeAmount,
}: PoolFormProps & {
  form: ValidatedForm<AdvancedWithdrawValues, object, AdvancedWithdrawComputed>
  hasStaked: boolean
  unstakeAmount?: Decimal
  canWithdrawWrapped: boolean | undefined
  canWithdrawUnbalanced: boolean
  lpAmountUsd: Decimal | undefined
  lpBalance: QueryProp<Decimal>
  maxLpAmount: QueryProp<Decimal>
  canBalance: boolean | undefined
  onBalancedChange: (balanced: boolean) => void
  onLpChange: (amount: Decimal | undefined) => void
  onTokenChange: (index: number, amount: Decimal | undefined) => void
}) => (
  <Form onSubmit={onSubmit} footer={footer}>
    {form.values.isBalanced && (
      <FormTokenInput
        form={form}
        name="lpAmount"
        relatedFields={LP_AMOUNT_RELATED_FIELDS}
        max={{ balance: maxLpAmount }}
        label={t`LP amount`}
        inputBalanceUsd={lpAmountUsd}
        onBalance={onLpChange}
        walletBalance={{ symbol: t`LP Tokens`, balance: lpBalance }}
        disabled={isPending || !canBalance}
        testId="pool-withdraw-lp-input"
      />
    )}
    <PoolTokenInputs
      form={form}
      tokens={tokens}
      disabled={isPending || (form.values.isBalanced && !canBalance)}
      showBalance={false}
      onValueChange={onTokenChange}
    />
    {canWithdrawUnbalanced && (
      <CheckboxField
        label={t`Withdraw custom balances`}
        checked={!form.values.isBalanced}
        onChange={event => onBalancedChange(!event.target.checked)}
        disabled={isPending || !canBalance}
        testIdPrefix="withdraw-unbalanced"
      />
    )}
    {canWithdrawWrapped && (
      <WrappedWithdrawCheckbox
        checked={!!form.values.isWrapped}
        onChange={isWrapped => form.update({ isWrapped }, { mode: 'immediate' })}
        disabled={isPending}
      />
    )}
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
      handledErrors={notFalsyArray(
        form.values.isBalanced && (['lpAmount', ...LP_AMOUNT_RELATED_FIELDS] as const),
        allTokenFields(tokens?.length),
      )}
      userAddress={userAddress}
    />
  </Form>
)
