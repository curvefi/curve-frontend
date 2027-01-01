import type {
  DepositMutationParams,
  DepositMutationContext,
  DepositMutationOptions,
} from '@/stellar/features/deposit/types'
import { fetchDepositSimulation, invalidateDepositSimulation } from '@/stellar/queries/deposit/deposit-simulation.query'
import { invalidateExpectedLp } from '@/stellar/queries/pool/expected-lp.query'
import type { PoolParams, UserParams } from '@/stellar/queries/query-types'
import { depositMutationValidationSuite } from '@/stellar/queries/validation/deposit.validation'
import { getPoolAmounts, getPoolMaxAmounts, type PoolDepositForm } from '@ui/features/pool-forms/pool-form.utils'
import { t } from '@ui/lib/i18n'
import { invalidatePoolLiquidity } from './invalidatePoolLiquidity'
import { useStellarMutation } from './useStellarMutation'

export const useDepositMutation = ({ context, tokens, onReset }: DepositMutationOptions) => {
  const { network, pool, account }: PoolParams & UserParams = context
  const {
    mutate: deposit,
    error,
    isPending,
    isSuccess,
    status,
  } = useStellarMutation<DepositMutationParams, DepositMutationContext, DepositMutationOptions['context']>({
    mutationKey: [{ network, pool, account, name: 'deposit' }] as const,
    buildContext: ({ network, pool, tokens, decimals }, baseContext) =>
      ({ ...baseContext, network, pool, tokens, decimals }) as DepositMutationContext,
    createTransaction: (values, context) => fetchDepositSimulation({ ...values, ...context }, { staleTime: 0 }),
    validationSuite: depositMutationValidationSuite,
    context,
    pendingMessage: () => t`Preparing deposit`,
    successMessage: () => t`Deposit confirmed`,
    onReset,
    syncWithChain: async (_, values, context) => {
      const submitted = { ...values, ...context }
      await Promise.allSettled([
        invalidatePoolLiquidity(submitted),
        invalidateExpectedLp({ ...submitted, isDeposit: true }),
        invalidateDepositSimulation(submitted),
      ])
    },
  })
  const mutate = (values: Omit<DepositMutationParams, 'tokens'>) => deposit({ ...values, tokens })
  const onSubmit = (values: PoolDepositForm) =>
    mutate({
      ...values,
      amounts: getPoolAmounts(values, values.decimals?.length),
      maxAmounts: getPoolMaxAmounts(values, values.decimals?.length),
    })
  return { onSubmit, mutate, error, isPending, isSuccess, status }
}
