import { requireLib } from '@evm-ui/features/connect-wallet'
import { useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import type { Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'
import { fetchBridgeCost } from '../queries/bridge-cost.query'
import type { BridgeForm, BridgeFormContext, BridgeMutation } from '../types'
import { bridgeMutationValidationSuite } from '../validation/bridge.validation'

export const useBridgeMutation = ({ context, onReset }: { context: BridgeFormContext; onReset: () => void }) => {
  const { mutate, error, isPending } = useEvmMutation<BridgeMutation, BridgeFormContext>({
    mutationKey: [{ chainId: context.chainId, name: 'bridge' }] as const,
    mutationFn: async ({ amount, chainId }) => {
      const curve = requireLib('curveApi')
      await fetchBridgeCost({ chainId }) // Must be called before bridging to cache the value
      return await curve.fastBridge.bridge(amount).then(({ hash }) => ({ hash: hash as Hex }))
    },
    validationSuite: bridgeMutationValidationSuite,
    context,
    pendingMessage: mutation => t`Bridging... ${formatToken(mutation.amount, 'crvUSD', 'amount')}`,
    successMessage: mutation => t`Bridged! ${formatToken(mutation.amount, 'crvUSD', 'amount')}`,
    onReset,
  })

  return { onSubmit: async (form: BridgeForm) => await mutate(form as BridgeMutation), mutate, error, isPending }
}
