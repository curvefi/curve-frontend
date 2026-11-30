import { useConnection } from 'wagmi'
import { LoanFormTokenInput } from '@/llamalend/widgets/action-card/LoanFormTokenInput'
import { SCRVUSD_VAULT_ADDRESS } from '@/loan/constants'
import { networks, networksIdMapper } from '@/loan/networks'
import type { NetworkUrlParams } from '@/loan/types/loan.types'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { q } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { useScrvUsdWithdrawForm } from './hooks/useScrvUsdWithdrawForm'
import { ScrvUsdWithdrawInfoList } from './ScrvUsdWithdrawInfoList'

export const ScrvUsdWithdrawForm = ({ network }: NetworkUrlParams) => {
  const { isConnected } = useConnection()
  const chainId = networksIdMapper[network]
  const {
    form,
    params,
    isPending,
    isLoading,
    isDisabled,
    userAddress,
    error,
    formErrors,
    max,
    positionBalance,
    onSubmit,
  } = useScrvUsdWithdrawForm({ chainId })
  const networkConfig = networks[chainId]

  return (
    <Form onSubmit={onSubmit} footer={<ScrvUsdWithdrawInfoList form={form} params={params} />}>
      <LoanFormTokenInput
        label={t`Amount to withdraw`}
        token={{ address: SCRVUSD_VAULT_ADDRESS, symbol: 'scrvUSD' }}
        blockchainId={networkConfig.blockchainId}
        name="withdrawAmount"
        form={form}
        max={{ ...q(max), fieldName: max.fieldName }}
        testId="scrvusd-withdraw-input"
        network={networkConfig}
        positionBalance={{ position: positionBalance, tooltip: t`scrvUSD balance` }}
        hideBalance={!isConnected}
        disabled={!isConnected}
      />
      <EvmFormButton
        pending={isPending}
        loading={isLoading}
        disabled={isDisabled}
        connectWalletTestId="scrvusd-withdraw-connect-wallet-button"
        label={params.isFull ? t`Redeem` : t`Withdraw`}
        testId="scrvusd-withdraw-submit-button"
      />
      <FormAlerts
        error={error}
        formErrors={formErrors}
        handledErrors={['withdrawAmount', 'maxWithdrawAmount']}
        userAddress={userAddress}
      />
    </Form>
  )
}
