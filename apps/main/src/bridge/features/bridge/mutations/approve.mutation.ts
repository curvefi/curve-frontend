import { requireLib } from '@evm-ui/features/connect-wallet'
import { useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import type { Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'
import { invalidateBridgeIsApproved } from '../queries/bridge-is-approved'
import type { BridgeForm, BridgeFormContext, BridgeMutation } from '../types'
import { bridgeMutationValidationSuite } from '../validation/bridge.validation'

export const useBridgeApproveMutation = (context: BridgeFormContext) => {
  const { mutate, error, isPending } = useEvmMutation<BridgeMutation, BridgeFormContext>({
    mutationKey: [{ chainId: context.chainId, name: 'bridge-approve' }] as const,
    mutationFn: async ({ amount }) =>
      await requireLib('curveApi')
        .fastBridge.approve(amount)
        .then(([hash]) => ({ hash: hash as Hex })),
    validationSuite: bridgeMutationValidationSuite,
    context,
    pendingMessage: mutation => t`Approving... ${formatToken(mutation.amount, 'crvUSD', 'amount')}`,
    successMessage: mutation => t`Approved! ${formatToken(mutation.amount, 'crvUSD', 'amount')}`,
    syncWithChain: (_data, _receipt, params) => invalidateBridgeIsApproved(params),
  })

  return { onSubmit: async (form: BridgeForm) => await mutate(form as BridgeMutation), mutate, error, isPending }
}
