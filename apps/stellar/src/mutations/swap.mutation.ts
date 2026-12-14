import { useCallback } from 'react'
import type { SwapMutationOptions } from '@/stellar/features/swap/types'
import { fetchSwapSimulation, invalidateSwapSimulation } from '@/stellar/queries/swap/swap-simulation.query'
import { swapValidationSuite } from '@/stellar/queries/validation/swap.validation'
import type { SwapFormValues, SwapMutation } from '@ui/features/pool-forms/swap/swap-form.utils'
import { queryClient } from '@ui/features/queries/query-client'
import { t } from '@ui/lib/i18n'
import { invalidatePoolLiquidity } from './invalidatePoolLiquidity'
import { useStellarMutation } from './useStellarMutation'

export const useSwapMutation = ({ tokens, onReset, ...params }: SwapMutationOptions) => {
  const { network, pool, account } = params
  const { mutate, error, isPending } = useStellarMutation<SwapMutation>({
    mutationKey: [{ network, pool, account, name: 'swap' }] as const,
    createTransaction: (values, { account }) =>
      fetchSwapSimulation({ ...values, ...params, account }, { staleTime: 0 }),
    validationSuite: swapValidationSuite,
    validationParams: params,
    pendingMessage: () => t`Preparing swap`,
    successMessage: () => t`Swap confirmed`,
    onReset,
    syncWithChain: async (_, values, { account }) => {
      const submitted = { ...values, ...params, account }
      await Promise.allSettled([
        invalidatePoolLiquidity({ ...submitted, tokens }),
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
