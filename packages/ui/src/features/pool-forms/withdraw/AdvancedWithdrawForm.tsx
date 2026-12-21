import type { Decimal } from '@primitives/decimal.utils'
import { notFalsyArray } from '@primitives/objects.utils'
import { Form } from '@ui/features/forms/components/Form'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { FormTokenInput } from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { FormButton } from '@ui/features/forms/FormButton'
import type { FormControl } from '@ui/features/forms/useFormValidation'
import type { PoolFormProps } from '@ui/features/pool-forms/pool-form.types'
import { allTokenFields } from '@ui/features/pool-forms/pool-form.utils'
import { PoolTokenInputs } from '@ui/features/pool-forms/PoolTokenInputs'
import { type QueryProp, toQuery } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import type {
  AdvancedWithdrawComputed,
  AdvancedWithdrawFormValues,
  AdvancedWithdrawValues,
} from './withdraw-form.utils'
import { WrappedWithdrawCheckbox } from './WrappedWithdrawCheckbox'

const LP_AMOUNT_RELATED_FIELDS = [
  'maxLpAmount',
  'supply',
  'seedLock',
  'expectedLp',
] satisfies (keyof AdvancedWithdrawComputed)[]

export const AdvancedWithdrawForm = ({
  form,
  params,
  tokens,
  onSubmit,
  footer,
  wallet,
  isPending,
  isLoading,
  isDisabled,
  error,
  formErrors,
  userAddress,
  lpAmountUsd,
  lpBalance,
  canBalance,
  onBalancedChange,
  onLpChange,
  onTokenChange,
  canWithdrawWrapped,
  canWithdrawUnbalanced,
  hasStaked,
}: Omit<PoolFormProps<AdvancedWithdrawFormValues>, 'form'> & {
  form: FormControl<AdvancedWithdrawValues>
  params: Pick<AdvancedWithdrawComputed, 'maxLpAmount'>
  hasStaked: boolean
  canWithdrawWrapped: boolean | undefined
  canWithdrawUnbalanced: boolean
  lpAmountUsd: Decimal | undefined
  lpBalance: QueryProp<Decimal>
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
        max={{ balance: toQuery(params.maxLpAmount, lpBalance) }}
        label={t`LP amount`}
        inputBalanceUsd={lpAmountUsd}
        onBalance={onLpChange}
        walletBalance={{ symbol: t`LP Tokens`, balance: lpBalance }}
        disabled={isPending || !canBalance}
        testId="pool-withdraw-lp-input"
        {...(hasStaked && { message: t`You have staked LP tokens. Use the Unstake tab before withdrawing them.` })}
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
        onChange={isWrapped => form.update({ isWrapped })}
        disabled={isPending}
      />
    )}
    <FormButton
      {...wallet}
      pending={isPending}
      loading={isLoading}
      disabled={isDisabled}
      label={t`Withdraw`}
      testId="pool-withdraw-submit"
      connectWalletTestId="pool-withdraw-connect-wallet"
    />
    <FormAlerts
      error={error}
      formErrors={formErrors}
      handledErrors={notFalsyArray(
        form.values.isBalanced && (['lpAmount', ...LP_AMOUNT_RELATED_FIELDS] as const),
        allTokenFields(tokens?.length),
      )}
      userAddress={userAddress}
    />
  </Form>
)
