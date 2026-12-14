import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { FormTokenInput } from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import type { FormControl } from '@ui/features/forms/useFormValidation'
import { PoolTokenSelector } from '@ui/features/pool-forms/PoolTokenSelector'
import type { QueryProp } from '@ui/features/queries/util'
import { decimalMultiply } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import type { PoolToken } from '../PoolTokenInput'
import { reverseSwap, SWAP_FIELDS, type SwapValues, type SwapSide } from './swap-form.utils'

const INPUT_BY_SIDE = {
  pay: { label: t`You pay`, testId: 'pool-swap-pay', selectorLabel: t`Token to sell` },
  receive: { label: t`You receive (estimated)`, testId: 'pool-swap-receive', selectorLabel: t`Token to receive` },
} as const

export const SwapTokenInput = ({
  form,
  tokens,
  side,
  balance,
  max,
  disabled,
  onSettingsChange,
}: {
  form: FormControl<SwapValues>
  onSettingsChange: (updates: Partial<SwapValues>) => void
  tokens: QueryProp<PoolToken>[] | undefined
  side: SwapSide
  balance: QueryProp<Decimal | null>
  max: QueryProp<Decimal>
  disabled: boolean
}) => {
  const { amountField: name, amountIndexField, calculatedIndexField } = SWAP_FIELDS[side]
  const { label, testId, selectorLabel } = INPUT_BY_SIDE[side]
  const { values } = form
  const { data: token, error: tokenError } = tokens?.[values[amountIndexField]] ?? {}

  return (
    <FormTokenInput
      form={form}
      name={name}
      relatedFields={[
        {
          field: [name, side === 'pay' ? 'maxAmount' : 'maxOutput'],
          ignoreTouched: form.isTouched('inputAmount', 'outputAmount'),
        },
      ]}
      label={label}
      testId={testId}
      tokenSelector={
        <PoolTokenSelector
          tokens={tokens}
          selectedIndex={values[amountIndexField]}
          disabled={disabled}
          label={selectorLabel}
          onToken={index =>
            onSettingsChange(
              index === values[calculatedIndexField] ? reverseSwap(values) : { [amountIndexField]: index },
            )
          }
        />
      }
      validationError={tokenError ?? balance.error}
      onBalance={amount => {
        const updates: Partial<SwapValues> = { [name]: amount, editedSide: side }
        form.update(updates)
      }}
      inputBalanceUsd={maybes([values[name], token?.usdRate], decimalMultiply)}
      walletBalance={token && { symbol: token.symbol, balance: token.balance }}
      {...(side === 'pay' && { max: { balance: max } })}
      disabled={disabled}
    />
  )
}
