import { type ReactNode } from 'react'
import { useConnection } from 'wagmi'
import type { LlamaNetwork } from '@/llamalend/llamalend.types'
import type { INetworkName } from '@curvefi/llamalend-api/lib/interfaces'
import { useTokenBalance } from '@evm-ui/hooks/useTokenBalance'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import type { Decimal } from '@primitives/decimal.utils'
import { fromEntries } from '@primitives/objects.utils'
import type { IconToken } from '@ui/components/TokenIcon'
import { TokenLabel } from '@ui/components/TokenLabel'
import {
  FormTokenInput,
  type TokenFieldProps,
  type TokenInputForm,
} from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import { getTokenInputValue } from '@ui/features/forms/controls/LargeTokenInput/large-token-input.utils'
import type { LargeTokenInputProps } from '@ui/features/forms/controls/LargeTokenInput/LargeTokenInput'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { LlamaIcon } from '@ui/icons/LlamaIcon'
import { decimal } from '@ui/lib/decimal'
import type { FieldName } from '@ui/lib/validation/types'

type WalletBalanceProps = NonNullable<LargeTokenInputProps['walletBalance']>

export type LoanFormTokenInputProps<TForm extends TokenInputForm, K extends string> = TokenFieldProps<TForm, K> &
  (
    | { disabled: true }
    | { disabled?: boolean; form: Pick<ValidatedForm<Record<NoInfer<K>, Decimal | undefined>>, 'update'> }
  ) & {
    label: string
    token: IconToken | undefined
    blockchainId: INetworkName | undefined
    /**
     * Optional max-value query for this field, including loading and error state.
     * When present, it also carries an optional related max-field name whose errors should be reflected here.
     */
    max?: QueryProp<Decimal> & { fieldName: NoInfer<FieldName<TForm['formState']['errors']>>; onMax?: () => void }
    relatedFields?: NoInfer<FieldName<TForm['formState']['errors']>>[]
    testId: string
    message?: LargeTokenInputProps['message']
    maxMessage?: ReactNode
    /**
     * Optional, displays the position balance instead of the wallet balance.
     */
    positionBalance?: { position: QueryProp<Decimal>; tooltip?: WalletBalanceProps['tooltip'] }
    /**
     * The network of the token.
     */
    network: LlamaNetwork
    tokenSelector?: ReactNode
    hideBalance?: boolean
    /**
     * Optional callback when the value changes (from user typing or clicking chips).
     * Called after the form value is set.
     */
    onValueChange?: (value: Decimal | undefined) => void
  }

/**
 * A large token input field for loan forms, with balance and max handling.
 */
export const LoanFormTokenInput = <TForm extends TokenInputForm, K extends string>({
  label,
  token,
  blockchainId,
  max,
  relatedFields = [],
  testId,
  message,
  maxMessage,
  network,
  positionBalance,
  tokenSelector,
  hideBalance,
  onValueChange,
  ...field
}: LoanFormTokenInputProps<TForm, K>) => {
  const { address: userAddress } = useConnection()
  const balance = useTokenBalance({ chainId: network?.chainId, userAddress, tokenAddress: token?.address })
  const usdRate = useTokenUsdRate({ chainId: network?.chainId, tokenAddress: token?.address })

  const { position, tooltip } = positionBalance ?? {}
  const walletBalance = {
    balance: position ?? q(balance),
    symbol: token?.symbol,
    usdRate: q(usdRate),
    tooltip,
    prefix: position && LlamaIcon,
  }

  return (
    <FormTokenInput<TForm, K>
      {...field}
      label={label}
      testId={testId}
      tokenSelector={
        tokenSelector ?? (
          <TokenLabel
            blockchainId={blockchainId}
            tooltip={token?.symbol}
            token={token}
            label={token?.symbol ?? '?'}
            size="lg"
          />
        )
      }
      onBalance={(v?: Decimal) => {
        if (field.disabled) return // non-reachable, but this narrows the type of form.update
        if (v && max?.onMax && v === max.data) return max.onMax()
        field.form.update(fromEntries<K, Decimal | undefined>([[field.name, v]]))
        onValueChange?.(v)
      }}
      {...(!hideBalance && { walletBalance })}
      relatedFields={max ? [max.fieldName, ...relatedFields] : relatedFields}
      max={max && { balance: max, chips: 'range', onMax: max.onMax }}
      inputBalanceUsd={mapQuery(usdRate, rate => decimal(rate * +(getTokenInputValue<K>(field) ?? 0)))}
      message={message ?? maxMessage}
    />
  )
}
