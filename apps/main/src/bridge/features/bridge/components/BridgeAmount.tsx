import { CRVUSD_ADDRESS } from '@evm-ui/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { TokenLabel } from '@ui/components/TokenLabel'
import { FormTokenInput } from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import type { LargeTokenInputProps } from '@ui/features/forms/controls/LargeTokenInput/LargeTokenInput'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import type { BridgeCalculatedValues, BridgeFormContext, BridgeFormValues } from '../types'

export type BridgeAmountProps = {
  /** Whether the input is disabled (e.g. during a pending transaction or invalid form) */
  disabled: boolean
  form: ValidatedForm<BridgeFormValues, BridgeFormContext, BridgeCalculatedValues>
  /** Wallet balance of the current amount of tokens the user wants to bridge in their wallet */
  walletBalance: QueryProp<Decimal>
  /** USD equivalent of the entered amount, displayed as helper text. */
  inputBalanceUsd: LargeTokenInputProps['inputBalanceUsd']
}

/** Token amount input for the FastBridge. Currently hardcoded to crvUSD as the only supported bridging token. */
export const BridgeAmount = ({ disabled, form, walletBalance, inputBalanceUsd }: BridgeAmountProps) => (
  <FormTokenInput
    form={form}
    name="amount"
    label={t`Amount to send`}
    disabled={disabled}
    // For now FastBride only support bridging crvUSD
    tokenSelector={<TokenLabel blockchainId="ethereum" token={{ address: CRVUSD_ADDRESS }} label="crvUSD" size="lg" />}
    relatedFields={['min', 'max', 'walletBalance']}
    walletBalance={{ balance: walletBalance, symbol: 'crvUSD' }}
    inputBalanceUsd={inputBalanceUsd}
    onBalance={amount => form.update({ amount })}
  />
)
