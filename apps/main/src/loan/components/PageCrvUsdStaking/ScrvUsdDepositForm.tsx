import { useConnection } from 'wagmi'
import { LoanFormTokenInput } from '@/llamalend/widgets/action-card/LoanFormTokenInput'
import { CRVUSD_ADDRESS } from '@/loan/constants'
import { networks, networksIdMapper } from '@/loan/networks'
import type { NetworkUrlParams } from '@/loan/types/loan.types'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { q } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { useScrvUsdDepositForm } from './hooks/useScrvUsdDepositForm'
import { ScrvUsdDepositInfoList } from './ScrvUsdDepositInfoList'

export const ScrvUsdDepositForm = ({ network }: NetworkUrlParams) => {
  const { isConnected } = useConnection()
  const chainId = networksIdMapper[network]
  const {
    form,
    params,
    approveInfinite,
    isApproved,
    isPending,
    isLoading,
    isDisabled,
    userAddress,
    error,
    formErrors,
    max,
    onApproveInfiniteToggle,
    onSubmit,
  } = useScrvUsdDepositForm({ chainId })
  const networkConfig = networks[chainId]
  return (
    <Form
      onSubmit={onSubmit}
      footer={
        <ScrvUsdDepositInfoList
          chainId={chainId}
          params={params}
          isOpen={form.isTouched('depositAmount')}
          isApproved={isApproved.data}
          approveInfinite={approveInfinite}
          onApproveInfiniteToggle={onApproveInfiniteToggle}
        />
      }
    >
      <LoanFormTokenInput
        label={t`Amount to deposit`}
        token={{ address: CRVUSD_ADDRESS, symbol: 'crvUSD' }}
        blockchainId={networkConfig.blockchainId}
        name="depositAmount"
        form={form}
        max={{ ...q(max), fieldName: max.fieldName }}
        testId="scrvusd-deposit-input"
        network={networkConfig}
        hideBalance={!isConnected}
        disabled={!isConnected}
      />
      <EvmFormButton
        pending={isPending}
        loading={isLoading}
        disabled={isDisabled}
        connectWalletTestId="scrvusd-deposit-connect-wallet-button"
        label={[isApproved.data === false && t`Approve`, t`Deposit`]}
        testId="scrvusd-deposit-submit-button"
      />
      <FormAlerts
        error={error}
        formErrors={formErrors}
        handledErrors={['depositAmount', 'maxDepositAmount']}
        userAddress={userAddress}
      />
    </Form>
  )
}
