import { useCallback } from 'react'
import { useConfig, useConnection } from 'wagmi'
import { usePoolMutation } from '@/dex/mutations/usePoolMutation'
import { fetchDepositIsApproved } from '@/dex/queries/deposit/deposit-approved.query'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import { waitForApproval } from '@evm-ui/utils'
import type { Address, Hex } from '@primitives/address.utils'
import { notFalsy } from '@primitives/objects.utils'
import { joinButtonText } from '@primitives/string.utils'
import { depositAction, getPoolAmounts, type PoolDepositForm } from '@ui/features/pool-forms/pool-form.utils'
import { t } from '@ui/lib/i18n'
import { userDepositParamsValidationSuite } from './deposit.validation'
import type { DepositMutation } from './types'

export const useDepositMutation = ({
  chainId,
  poolAddress,
  tokenCount,
  onReset,
}: {
  chainId: number
  poolAddress: Address
  tokenCount: number
  onReset?: () => void
}) => {
  const { address: userAddress } = useConnection()
  const config = useConfig()
  const { mutate, error, isPending, isSuccess, status } = usePoolMutation<DepositMutation>({
    chainId,
    poolAddress,
    mutationKey: [{ name: 'deposit', chainId, poolAddress, userAddress }] as const,
    mutationFn: async (variables, { pool, userAddress }) => {
      const { amounts, slippage, stake } = variables
      const method = depositAction(variables)
      await waitForApproval({
        isApproved: async () =>
          await fetchDepositIsApproved({ chainId, poolAddress, userAddress, ...variables }, { staleTime: 0 }),
        onApprove: async () => (await pool[`${method}Approve`](amounts)) as Hex[],
        message: t`Approved ${joinButtonText(t`deposit`, stake && t`stake`)}`,
        config,
      })
      return { hash: (await pool[method](amounts, +slippage)) as Hex }
    },
    pendingMessage: ({ stake }) => t`${joinButtonText(t`Depositing`, stake && t`staking`)}...`,
    successMessage: ({ stake }) => t`${joinButtonText(t`Deposit`, stake && t`stake`)} successful!`,
    syncWithChain: (_, __, ___, { userAddress, pool }) =>
      invalidateTokenBalances(config, {
        chainId,
        userAddress,
        tokenAddresses: notFalsy(pool.gauge?.address) as Address[],
      }),
    validationSuite: userDepositParamsValidationSuite,
    onReset,
  })

  const onSubmit = useCallback(
    (values: PoolDepositForm) => mutate({ ...values, amounts: getPoolAmounts(values, tokenCount) } as DepositMutation),
    [mutate, tokenCount],
  )

  return { error, isPending, isSuccess, status, onSubmit, mutate }
}
