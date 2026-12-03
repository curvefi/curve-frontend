import { useCallback } from 'react'
import type { DepositMutation, DepositMutationContext, DepositMutationOptions } from '@/stellar/features/deposit/types'
import { fetchDepositSimulation, invalidateDepositSimulation } from '@/stellar/queries/deposit/deposit-simulation.query'
import { invalidateExpectedLp } from '@/stellar/queries/pool/expected-lp.query'
import { depositMutationValidationSuite } from '@/stellar/queries/validation/deposit.validation'
import {
  getIsSeed,
  getPoolAmounts,
  getPoolMaxAmounts,
  type PoolDepositForm,
} from '@ui/features/pool-forms/pool-form.utils'
import { t } from '@ui/lib/i18n'
import { invalidatePoolLiquidity } from './invalidatePoolLiquidity'
import { useStellarMutation } from './useStellarMutation'

export const useDepositMutation = ({ network, pool, account, tokens, expectedLp, onReset }: DepositMutationOptions) => {
  const { mutate, error, isPending, isSuccess, status } = useStellarMutation<DepositMutation, DepositMutationContext>({
    mutationKey: [{ network, pool, account, name: 'deposit' }] as const,
    buildContext: (_, baseContext) => ({ ...baseContext, network, pool, tokens, expectedLp }) as DepositMutationContext,
    createTransaction: (values, context) => fetchDepositSimulation({ ...values, ...context }, { staleTime: 0 }),
    validationSuite: depositMutationValidationSuite,
    validationParams: { network, pool, account, tokens, expectedLp },
    pendingMessage: () => t`Preparing deposit`,
    successMessage: () => t`Deposit confirmed`,
    onReset,
    onSuccess: async (_, values, context) => {
      const submitted = { ...values, ...context }
      await Promise.allSettled([
        invalidatePoolLiquidity(submitted),
        invalidateExpectedLp({ ...submitted, isDeposit: true }),
        invalidateDepositSimulation(submitted),
      ])
    },
  })
  const onSubmit = useCallback(
    (values: PoolDepositForm) =>
      mutate({
        ...values,
        isSeed: getIsSeed(values.supply),
        amounts: getPoolAmounts(values, values.decimals?.length),
        maxAmounts: getPoolMaxAmounts(values, values.decimals?.length),
      } as DepositMutation),
    [mutate],
  )
  return { onSubmit, mutate, error, isPending, isSuccess, status }
}
