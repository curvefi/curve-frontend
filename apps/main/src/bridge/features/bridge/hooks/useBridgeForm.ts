import { useMemo } from 'react'
import { useConnection } from 'wagmi'
import { useCurve } from '@evm-ui/features/connect-wallet'
import { useTokenBalance } from '@evm-ui/hooks/useTokenBalance'
import { createApprovedEstimateGasHook } from '@evm-ui/queries/gas-info.query'
import type { Address } from '@primitives/address.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { mapQuery, q } from '@ui/features/queries/util'
import type { BridgeFormParams } from '../BridgeFormTabs'
import { useBridgeApproveMutation } from '../mutations/approve.mutation'
import { useBridgeMutation } from '../mutations/bridge.mutation'
import { useBridgeApproveGasEstimate } from '../queries/bridge-approve-gas-estimate'
import { useBridgeCapacity } from '../queries/bridge-capacity.query'
import { useBridgeCost } from '../queries/bridge-cost.query'
import { useBridgeGasEstimate } from '../queries/bridge-gas-estimate'
import { useBridgeIsApproved } from '../queries/bridge-is-approved'
import type { BridgeFormContext, BridgeFormValues } from '../types'
import { bridgeFormValidationSuite } from '../validation/bridge.validation'

export const useBridgeForm = ({ chainId, networks }: BridgeFormParams) => {
  const { address: userAddress, isConnected } = useConnection()
  const inputs = useFormValues<BridgeFormValues, BridgeFormContext>({
    defaultValues: { amount: undefined },
    context: { chainId, userAddress },
  })
  const { params } = inputs
  const { curveApi: curve } = useCurve()
  const bridgeNetworks = useMemo(() => curve?.fastBridge.getSupportedNetworks() ?? [], [curve?.fastBridge])
  const supportedNetworks = useMemo(
    () => Object.values(networks).filter(network => bridgeNetworks.some(({ chainId }) => chainId === network.chainId)),
    [networks, bridgeNetworks],
  )
  // The chain selector updates the URL. Offer the first supported network when the route is unsupported.
  const fromChainId = (supportedNetworks.find(network => network.chainId === chainId) ?? supportedNetworks[0])?.chainId
  const isWrongNetwork = fromChainId != null && chainId !== fromChainId
  const walletBalance = useTokenBalance({
    ...inputs.context,
    tokenAddress: bridgeNetworks.find(network => network.chainId === chainId)?.crvUsdAddress as Address | undefined,
  })
  const capacity = useBridgeCapacity(inputs.context)
  const isApproved = useBridgeIsApproved(params)
  const {
    onSubmit: onSubmitApprove,
    isPending: isApproving,
    error: approveError,
  } = useBridgeApproveMutation(inputs.context)

  // Bridge mutation
  const {
    onSubmit: onSubmitBridge,
    isPending: isBridging,
    error: bridgeError,
  } = useBridgeMutation({ context: inputs.context, onReset: inputs.reset })

  const isLoading = !supportedNetworks.length || walletBalance.isLoading || capacity.isLoading
  const form = useFormValidation({
    inputs,
    validation: bridgeFormValidationSuite,
    computed: { min: mapQuery(capacity, c => c.min), max: mapQuery(capacity, c => c.max), walletBalance },
    isSubmitting: isBridging || isApproving,
    disabled: isWrongNetwork || isLoading || isApproved.data == null,
  })

  return {
    form,
    fromChainId,
    walletBalance: q(walletBalance),
    supportedNetworks,
    isConnected,
    isWrongNetwork,
    isApproved,

    // Action infos
    bridgeCost: useBridgeCost(params),
    gas: createApprovedEstimateGasHook({
      useIsApproved: useBridgeIsApproved,
      useApproveEstimate: useBridgeApproveGasEstimate,
      useActionEstimate: useBridgeGasEstimate,
    })(params),

    error: approveError ?? bridgeError ?? form.error,

    onSubmit: form.handleSubmit(isApproved.data ? onSubmitBridge : onSubmitApprove),
  }
}
