import { useCallback } from 'react'
import { useConfig } from 'wagmi'
import { usePoolMutation } from '@/dex/mutations/usePoolMutation'
import { fetchDepositIsApproved } from '@/dex/queries/deposit/deposit-approved.query'
import { waitForApproval } from '@evm-ui/utils'
import type { Hex } from '@primitives/address.utils'
import { depositMethod, getPoolAmounts, type PoolDepositForm } from '@ui/features/pool-forms/pool-form.utils'
import { t } from '@ui/lib/i18n'
import { userDepositParamsValidationSuite } from './deposit.validation'
import type { DepositContext, DepositMutation } from './types'

export const useDepositMutation = ({
  context,
  tokenCount,
  onReset,
}: {
  context: DepositContext
  tokenCount: number
  onReset?: () => void
}) => {
  const { chainId, poolAddress, userAddress } = context
  const config = useConfig()
  const { mutate, error, isPending, isSuccess, status } = usePoolMutation<DepositMutation, DepositContext>({
    context,
    mutationKey: [{ name: 'deposit', chainId, poolAddress, userAddress }] as const,
    mutationFn: async (params, { pool }) => {
      const { amounts, slippage, isWrapped } = params
      await waitForApproval({
        isApproved: async () => await fetchDepositIsApproved(params, { staleTime: 0 }),
        onApprove: async () => (await pool[`${depositMethod(isWrapped)}Approve`](amounts)) as Hex[],
        message: t`Approved deposit`,
        config,
      })
      return { hash: (await pool[depositMethod(isWrapped)](amounts, +slippage)) as Hex }
    },
    pendingMessage: () => t`Depositing...`,
    successMessage: () => t`Deposit successful!`,
    validationSuite: userDepositParamsValidationSuite,
    onReset,
  })

  const onSubmit = useCallback(
    (values: PoolDepositForm) => mutate({ ...values, amounts: getPoolAmounts(values, tokenCount) }),
    [mutate, tokenCount],
  )

  return { error, isPending, isSuccess, status, onSubmit, mutate }
}
