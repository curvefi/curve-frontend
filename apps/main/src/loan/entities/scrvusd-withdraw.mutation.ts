import { useCallback } from 'react'
import { useConfig } from 'wagmi'
import type { ChainId } from '@/loan/types/loan.types'
import { requireLib } from '@evm-ui/features/connect-wallet'
import { type SyncWithChain, useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import type { Address, Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'
import { invalidateScrvUsdMutationQueries } from './scrvusd-mutation.helpers'
import type { ScrvUsdWithdrawForm, ScrvUsdWithdrawMutation } from './scrvusd.validation'
import { scrvUsdWithdrawMaxValidationSuite } from './scrvusd.validation'

type ScrvUsdWithdrawOptions = {
  chainId: ChainId
  userAddress: Address | undefined
  onReset: () => void
  syncWithChain?: SyncWithChain<ScrvUsdWithdrawMutation>
}

export const useScrvUsdWithdrawMutation = ({
  chainId,
  userAddress,
  syncWithChain,
  ...props
}: ScrvUsdWithdrawOptions) => {
  const config = useConfig()
  const { mutate, error, isPending } = useEvmMutation<ScrvUsdWithdrawMutation>({
    mutationKey: [{ chainId, userAddress, name: 'st_crvUSD.withdraw' }] as const,
    mutationFn: async ({ withdrawAmount, isFull, maxWithdrawAmount }) => {
      const { st_crvUSD } = requireLib('llamaApi')
      const shares = isFull ? maxWithdrawAmount : withdrawAmount
      return { hash: (await st_crvUSD.redeem(shares)) as Hex }
    },
    validationSuite: scrvUsdWithdrawMaxValidationSuite,
    validationParams: { chainId, userAddress },
    pendingMessage: ({ withdrawAmount }) => t`Withdrawing... ${formatToken(withdrawAmount, 'scrvUSD', 'amount')}`,
    successMessage: ({ withdrawAmount }) => t`Withdraw successful! ${formatToken(withdrawAmount, 'scrvUSD', 'amount')}`,
    syncWithChain: async (data, receipt, variables, context) => {
      await invalidateScrvUsdMutationQueries({ chainId, config, userAddress })
      await syncWithChain?.(data, receipt, variables, context)
    },
    ...props,
  })

  const onSubmit = useCallback((form: ScrvUsdWithdrawForm) => mutate(form as ScrvUsdWithdrawMutation), [mutate])

  return { onSubmit, mutate, error, isPending }
}
