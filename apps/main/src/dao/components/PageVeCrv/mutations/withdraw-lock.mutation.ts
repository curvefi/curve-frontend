import { requireLib } from '@evm-ui/features/connect-wallet'
import { type SyncWithChain, useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import type { Address, Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'
import type { WithdrawLockMutation } from '../queries/withdraw-lock.types'
import { withdrawLockValidationSuite } from '../queries/withdraw-lock.validation'

export const useWithdrawLockMutation = ({
  chainId,
  userAddress,
  currentDate,
  onReset,
  syncWithChain,
}: {
  chainId: number
  userAddress: Address | undefined
  currentDate: Date
  onReset: () => void
  syncWithChain: SyncWithChain<WithdrawLockMutation>
}) => {
  const { mutate, error, isPending } = useEvmMutation<WithdrawLockMutation>({
    mutationKey: [{ chainId, userAddress, name: 'lockCrv.withdraw' }] as const,
    mutationFn: async () => ({ hash: (await requireLib('curveApi').boosting.withdrawLockedCrv()) as Hex }),
    validationSuite: withdrawLockValidationSuite,
    context: { chainId, currentDate },
    pendingMessage: () => t`Withdrawing locked CRV...`,
    successMessage: () => t`CRV withdrawal successful.`,
    syncWithChain,
    onReset,
  })
  return { onSubmit: mutate, error, isPending }
}
