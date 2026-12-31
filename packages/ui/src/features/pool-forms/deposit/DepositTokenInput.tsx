import type { Decimal } from '@primitives/decimal.utils'
import { maybes, notFalsy } from '@primitives/objects.utils'
import { TokenLabel } from '@ui/components/TokenLabel'
import { LargeTokenInput, type LargeTokenInputProps } from '@ui/features/forms/controls/LargeTokenInput/LargeTokenInput'
import { getFieldError } from '@ui/features/forms/getFieldError'
import type { QueryProp } from '@ui/features/queries/util'
import { decimalMultiply } from '@ui/lib/decimal'
import { poolAmountField, poolMaxAmountField } from '../pool-form.utils'
import type { PoolToken } from '../PoolTokenInput'
import type { DepositFormProps } from './DepositForm'

export const DepositTokenInput = ({
  form,
  index,
  token,
  max,
  tokenSelector,
  validationError,
  disabled,
  ...props
}: Pick<DepositFormProps, 'form'> &
  Pick<LargeTokenInputProps, 'label' | 'disabled' | 'onBalance' | 'tokenSelector' | 'validationError'> & {
    index: number
    token: PoolToken | undefined
    max: QueryProp<Decimal> | undefined
  }) => {
  const amount = form.values.amounts?.[index]
  const error =
    getFieldError(form.formState, 'amounts', [
      poolAmountField(index),
      ...notFalsy(max?.data && !form.isDebouncing && poolMaxAmountField(index)),
    ]) ??
    validationError ??
    max?.error
  return (
    <LargeTokenInput
      {...props}
      name={poolAmountField(index)}
      value={amount}
      disabled={(disabled ?? !form.values.amounts) || index >= form.values.amounts.length}
      validationError={error}
      message={error?.message}
      maxBalance={max && { balance: max, chips: 'max' }}
      inputBalanceUsd={maybes([amount, token?.usdRate], decimalMultiply)}
      walletBalance={token && { symbol: token.symbol, balance: token.balance }}
      testId={`pool-token-input-${token?.address}`}
      tokenSelector={
        tokenSelector ??
        (token && (
          <TokenLabel
            blockchainId={token.blockchainId}
            token={token}
            label={token.symbol}
            size="md"
            disabled={disabled}
          />
        ))
      }
    />
  )
}
