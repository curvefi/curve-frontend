import { useCallback } from 'react'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { TokenLabel } from '@ui/components/TokenLabel'
import { useFormSync } from '@ui/features/forms'
import { FormTokenInput, type EditableAmountForm } from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import type { QueryProp } from '@ui/features/queries/util'
import { decimalMultiply } from '@ui/lib/decimal'
import type { LargeTokenInputProps } from '../forms/controls/LargeTokenInput/LargeTokenInput'
import {
  poolAmountField,
  poolMaxAmountField,
  type PoolAmountField,
  type PoolTokenComputed,
  type PoolTokenValues,
} from './pool-form.utils'

export type PoolTokenForm<TValues extends object, TComputed extends object> = EditableAmountForm<
  PoolTokenValues & TValues,
  object,
  PoolTokenComputed & TComputed,
  PoolAmountField
>

export type PoolToken = {
  blockchainId: string | undefined
  address: Address
  symbol: string
  balance: QueryProp<Decimal>
  usdRate: number | undefined
}

export const PoolTokenInput = <TValues extends object, TComputed extends object>({
  form,
  token: { blockchainId, address, symbol, usdRate },
  index,
  disabled,
  max,
  isMaxSelected = false,
  walletBalance,
  onMax,
  onValueChange,
}: {
  form: PoolTokenForm<TValues, TComputed>
  token: PoolToken
  index: number
  disabled: boolean
  walletBalance?: LargeTokenInputProps['walletBalance']
  /** Spendable maximum used for amount validation and the Max chip. */
  max?: QueryProp<Decimal>
  /** Keep this input at its maximum as the quote refreshes. */
  isMaxSelected?: boolean
  /** Apply the token's maximum, including dependent updates when the Max chip or displayed balance is clicked. */
  onMax?: (index: number) => void
  /** Applies the amount edit and any dependent form updates. */
  onValueChange: (index: number, value: Decimal | undefined) => void
}) => {
  const { values } = form
  const field = poolAmountField(index)
  const maxField = poolMaxAmountField(index)
  const amount = values[field]
  useFormSync<PoolTokenValues>(form, { [field]: max?.data }, isMaxSelected)
  return (
    <FormTokenInput<PoolTokenValues & TValues, object, PoolTokenComputed & TComputed, PoolAmountField>
      form={form}
      name={field}
      relatedFields={[maxField]}
      max={max && { balance: max, onMax: onMax && (() => onMax(index)) }}
      tokenSelector={
        <TokenLabel blockchainId={blockchainId} token={{ address }} label={symbol} size="md" disabled={disabled} />
      }
      onBalance={useCallback((value: Decimal | undefined) => onValueChange(index, value), [index, onValueChange])}
      disabled={disabled}
      inputBalanceUsd={maybes([amount, usdRate], decimalMultiply)}
      walletBalance={walletBalance}
      testId={`pool-token-input-${address}`}
    />
  )
}
