import { useMemo } from 'react'
import { getChainNativeCurrency } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { bridgePages } from '@evm-ui/shared/routes'
import { CRVUSD_ADDRESS, requireBlockchainId } from '@evm-ui/utils'
import { Chain } from '@primitives/network.utils'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { useNetworksTVL } from '@ui/features/queries/prices-networks.query'
import { q } from '@ui/features/queries/util'
import { useNavigate } from '@ui/hooks/router'
import { decimal } from '@ui/lib/decimal'
import type { BridgeFormParams } from '../BridgeFormTabs'
import type { BridgeAlert } from '../hooks/useBridgeAlert'
import { useBridgeForm } from '../hooks/useBridgeForm'
import { BridgeActionInfos } from './BridgeActionInfos'
import { BridgeFormContent } from './BridgeFormContent'
import { BridgeInfoAlert } from './BridgeInfoAlert'

/** Hooks up the bridge form content with an actual form and hooks */
export const BridgeForm = ({
  chainId,
  networks,
  bridgeDisabledAlert,
}: BridgeFormParams & { bridgeDisabledAlert?: Pick<BridgeAlert, 'alertType' | 'message'> }) => {
  const navigate = useNavigate()

  const {
    form,
    fromChainId,
    isConnected,
    isWrongNetwork,
    walletBalance,
    supportedNetworks,
    isApproved,
    bridgeCost,
    gas,
    error,
    onSubmit,
  } = useBridgeForm({ chainId, networks })
  const { amount } = form.values

  // Fetch usd rate for input usd value. We only care about the mainnet rate.
  const { data: crvUsdRate } = useTokenUsdRate({ chainId: Chain.Ethereum, tokenAddress: CRVUSD_ADDRESS })
  const inputBalanceUsd = useMemo(
    () => (crvUsdRate && amount ? decimal(+amount * crvUsdRate) : undefined),
    [amount, crvUsdRate],
  )

  return (
    <Form
      onSubmit={onSubmit}
      footer={
        <>
          <BridgeActionInfos
            bridgeCost={q(bridgeCost)}
            gas={q(gas)}
            isApproved={isApproved.data}
            nativeTokenSymbol={getChainNativeCurrency(chainId)?.symbol}
          />
          <BridgeInfoAlert />
        </>
      }
    >
      <BridgeFormContent
        networks={supportedNetworks}
        tvls={useNetworksTVL('lending')}
        fromChainId={fromChainId}
        form={form}
        walletBalance={walletBalance}
        inputBalanceUsd={inputBalanceUsd}
        bridgeDisabledAlert={bridgeDisabledAlert}
        isPending={form.formState.isSubmitting}
        isApproved={isApproved?.data}
        isConnected={isConnected}
        isWrongNetwork={isWrongNetwork}
        onChangeNetwork={() => navigate(bridgePages.root({ blockchainId: requireBlockchainId(fromChainId as Chain) }))}
      />

      <FormAlerts
        error={error}
        formErrors={form.formState.visibleErrors}
        handledErrors={['amount', 'min', 'max', 'walletBalance']}
        userAddress={form.context.userAddress}
      />
    </Form>
  )
}
