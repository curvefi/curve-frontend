import { useCallback } from 'react'
import { requireLib } from '@evm-ui/features/connect-wallet'
import { type SyncWithChain, useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import type { Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'
import type { ExtendLockMutation } from '../queries/extend-lock.types'
import { extendLockQueryValidationSuite } from '../queries/extend-lock.validation'

export const useExtendLockMutation = ({
  chainId,
  onReset,
  syncWithChain,
}: {
  chainId: number
  onReset: () => void
  syncWithChain: SyncWithChain<ExtendLockMutation>
}) => {
  const { mutate, error, isPending } = useEvmMutation<ExtendLockMutation>({
    mutationKey: [{ chainId, name: 'lockCrv.extend' }] as const,
    mutationFn: async ({ days }) => ({ hash: (await requireLib('curveApi').boosting.increaseUnlockTime(days)) as Hex }),
    validationSuite: extendLockQueryValidationSuite,
    validationParams: { chainId },
    pendingMessage: () => t`Extending lock...`,
    successMessage: () => t`Lock date updated`,
    syncWithChain,
    onReset,
  })
  return { onSubmit: useCallback((values: ExtendLockMutation) => mutate(values), [mutate]), error, isPending }
}
