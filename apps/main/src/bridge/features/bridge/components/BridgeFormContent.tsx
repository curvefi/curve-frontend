import { AlertDisableForm } from '@ui/features/forms/AlertDisableForm'
import type { BridgeAlert } from '../hooks/useBridgeAlert'
import { BridgeAmount, type BridgeAmountProps } from './BridgeAmount'
import { BridgeButton, type BridgeButtonProps } from './BridgeButton'
import { BridgeTargets, type BridgeTargetsProps } from './BridgeTargets'

export type BridgeFormContentParams = Omit<BridgeButtonProps, 'disableChangeNetwork' | 'disableBridge'> &
  Pick<BridgeTargetsProps, 'networks' | 'tvls' | 'fromChainId' | 'onNetworkSelected'> &
  Omit<BridgeAmountProps, 'disabled'> & { bridgeDisabledAlert?: Pick<BridgeAlert, 'alertType' | 'message'> }

export const BridgeFormContent = ({
  networks,
  tvls,
  fromChainId,
  form,
  walletBalance,
  inputBalanceUsd,
  bridgeDisabledAlert,
  isPending,
  isApproved,
  isConnected,
  isWrongNetwork,
  onSubmit,
  onChangeNetwork,
  onNetworkSelected,
}: BridgeFormContentParams) => (
  <>
    <BridgeTargets
      networks={networks}
      tvls={tvls}
      fromChainId={fromChainId}
      disabled={isPending}
      loading={!networks.length}
      onNetworkSelected={onNetworkSelected}
    />

    <BridgeAmount disabled={isPending} form={form} walletBalance={walletBalance} inputBalanceUsd={inputBalanceUsd} />

    {bridgeDisabledAlert ? (
      <AlertDisableForm>{bridgeDisabledAlert.message}</AlertDisableForm>
    ) : (
      <BridgeButton
        disableChangeNetwork={!networks.length || isPending}
        disableBridge={form.isDisabled}
        isPending={isPending}
        isApproved={isApproved}
        isConnected={isConnected}
        isWrongNetwork={isWrongNetwork}
        onSubmit={onSubmit}
        onChangeNetwork={onChangeNetwork}
      />
    )}
  </>
)
