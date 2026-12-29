import { useCallback } from 'react'
import type { SwapMutationOptions } from '@/stellar/features/swap/types'
import { fetchSwapSimulation, invalidateSwapSimulation } from '@/stellar/queries/swap/swap-simulation.query'
import { swapValidationSuite } from '@/stellar/queries/validation/swap.validation'
import type { SwapFormValues, SwapMutation } from '@ui/features/pool-forms/swap/swap-form.utils'
import { queryClient } from '@ui/features/queries/query-client'
import { t } from '@ui/lib/i18n'
import { invalidatePoolLiquidity } from './invalidatePoolLiquidity'
import { type TransactionContext, useStellarMutation } from './useStellarMutation'

export const useSwapMutation = ({ onReset, context }: SwapMutationOptions) => {
  const { network, pool, account } = context
  const { mutate, error, isPending } = useStellarMutation<
    SwapMutation,
    TransactionContext,
    SwapMutationOptions['context']
  >({
    mutationKey: [{ network, pool, account, name: 'swap' }] as const,
    createTransaction: (values, { account }) => fetchSwapSimulation({ ...values, account }, { staleTime: 0 }),
    validationSuite: swapValidationSuite,
    context,
    pendingMessage: () => t`Preparing swap`,
    successMessage: () => t`Swap confirmed`,
    onReset,
    syncWithChain: async (_, values, { account }) => {
      const submitted = { ...values, account }
      await Promise.allSettled([
        invalidatePoolLiquidity(submitted),
        // Both quote directions and small reference trades depend on the changed reserves.
        queryClient.invalidateQueries({
          queryKey: [{ name: 'swap-quote', network: submitted.network, pool: submitted.pool }],
        }),
        invalidateSwapSimulation(submitted),
      ])
    },
  })
  const onSubmit = useCallback((values: SwapFormValues) => mutate(values as SwapMutation), [mutate])
  return { onSubmit, mutate, error, isPending }
}
