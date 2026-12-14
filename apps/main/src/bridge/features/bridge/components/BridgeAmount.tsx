import { CRVUSD_ADDRESS } from '@evm-ui/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { TokenLabel } from '@ui/components/TokenLabel'
import { HelperMessage } from '@ui/features/forms/controls/LargeTokenInput/HelperMessage'
import { LargeTokenInput, type LargeTokenInputProps } from '@ui/features/forms/controls/LargeTokenInput/LargeTokenInput'
import { type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

export type BridgeAmountProps = {
  /** Whether the input is disabled (e.g. during a pending transaction or invalid form) */
  disabled: boolean
  /** The current bridge amount value */
  amount: QueryProp<Decimal>
  /** Callback invoked when the user changes the amount */
  onAmount: NonNullable<LargeTokenInputProps['onBalance']>
  /** Wallet balance of the current amount of tokens the user wants to bridge in their wallet */
  walletBalance: Pick<NonNullable<LargeTokenInputProps['walletBalance']>, 'balance'>
  /** USD equivalent of the entered amount, displayed as helper text. */
  inputBalanceUsd: LargeTokenInputProps['inputBalanceUsd']
}

/** Token amount input for the FastBridge. Currently hardcoded to crvUSD as the only supported bridging token. */
export const BridgeAmount = ({ disabled, amount, onAmount, walletBalance, inputBalanceUsd }: BridgeAmountProps) => (
  <LargeTokenInput
    name="amount"
    label={t`Amount to send`}
    disabled={disabled}
    // For now FastBride only support bridging crvUSD
    tokenSelector={<TokenLabel blockchainId="ethereum" token={{ address: CRVUSD_ADDRESS }} label="crvUSD" size="lg" />}
    value={amount.data}
    validationError={amount.error}
    walletBalance={{ ...walletBalance, symbol: 'crvUSD' }}
    inputBalanceUsd={inputBalanceUsd}
    onBalance={onAmount}
  >
    {amount.error && <HelperMessage message={amount.error.message} isError />}
  </LargeTokenInput>
)
