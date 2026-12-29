import { useConfig, useConnection } from 'wagmi'
import { usePoolMutation } from '@/dex/mutations/usePoolMutation'
import { fetchWithdrawIsApproved } from '@/dex/queries/withdraw/withdraw-approved.query'
import type { PoolTemplate } from '@curvefi/api/lib/pools'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import { waitForApproval } from '@evm-ui/utils'
import type { Address, Hex } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { wrappedMethod } from '@ui/features/pool-forms/pool-form.utils'
import { useChainedMutation } from '@ui/features/queries/mutations/useChainedMutation'
import { type FieldsOrQueries, toValue } from '@ui/features/queries/util'
import { decimalGreaterThan, decimalMinus } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import type { UserWithdrawParams, WithdrawMutation, WithdrawQuoteParams } from './types'
import { getMaximumWithdrawBurn } from './withdraw.utils'
import { unstakeValidationSuite, userWithdrawParamsValidationSuite } from './withdraw.validation'

const approveWithdraw = async (
  pool: PoolTemplate,
  { isWrapped, amounts, ...params }: WithdrawMutation,
): Promise<Hex[]> => {
  if (isWrapped) return [] // Direct pool withdrawal needs no zap approval.
  switch (params.mode) {
    case 'balanced':
      return (await pool.withdrawApprove(params.lpAmount)) as Hex[]
    case 'unbalanced':
      return (await pool.withdrawImbalanceApprove(amounts)) as Hex[]
    case 'one-coin':
      return (await pool.withdrawOneCoinApprove(params.lpAmount)) as Hex[]
  }
}

const withdraw = async (
  pool: PoolTemplate,
  { isWrapped, slippage, amounts, ...params }: WithdrawMutation,
): Promise<Hex> => {
  switch (params.mode) {
    case 'balanced':
      return (await pool[`withdraw${wrappedMethod(isWrapped)}`](params.lpAmount, +slippage)) as Hex
    case 'unbalanced':
      // The SDK re-quotes LP burn using slippage; the displayed maximum is not a fixed execution cap.
      return (await pool[`withdrawImbalance${wrappedMethod(isWrapped)}`](amounts, +slippage)) as Hex
    case 'one-coin': {
      const { tokenIndex, lpAmount } = params
      return (await pool[`withdrawOneCoin${wrappedMethod(isWrapped)}`](lpAmount, tokenIndex, +slippage)) as Hex
    }
  }
}

export const useWithdrawMutation = ({
  params,
  unstake,
  expectedLp,
  walletBalance,
  onReset,
}: {
  params: FieldsOrQueries<UserWithdrawParams> &
    Pick<WithdrawQuoteParams, 'chainId' | 'poolAddress' | 'mode' | 'isWrapped' | 'slippage'>
  unstake: boolean
  expectedLp: Decimal | undefined
  walletBalance: Decimal | undefined
  onReset: () => void
}) => {
  const { address: userAddress } = useConnection()
  const { chainId, poolAddress, mode, isWrapped, slippage } = params
  const config = useConfig()
  const { mutate: unstakeLp } = usePoolMutation<{ lpAmount: Decimal }>({
    chainId,
    poolAddress,
    mutationKey: [{ name: 'unstake', chainId, poolAddress, userAddress }] as const,
    mutationFn: async ({ lpAmount }, { pool }) => ({ hash: (await pool.unstake(lpAmount)) as Hex }),
    pendingMessage: () => t`Unstaking LP tokens...`,
    successMessage: () => t`LP tokens unstaked`,
    validationSuite: unstakeValidationSuite,
    syncWithChain: (_, __, ___, { pool, userAddress }) =>
      invalidateTokenBalances(config, { chainId, userAddress, tokenAddresses: [pool.gauge.address as Address] }),
  })
  const { mutate: withdrawLp } = usePoolMutation<WithdrawMutation>({
    chainId,
    poolAddress,
    mutationKey: [{ name: 'withdraw', chainId, poolAddress, userAddress }] as const,
    mutationFn: async (values, { pool, userAddress }) => {
      const params = { ...values, chainId, poolAddress, userAddress }
      await waitForApproval({
        isApproved: async () => await fetchWithdrawIsApproved(params, { staleTime: 0 }),
        onApprove: async () => await approveWithdraw(pool, values),
        message: t`Approved withdrawal`,
        config,
      })
      return { hash: await withdraw(pool, values) }
    },
    pendingMessage: () => t`Withdrawing...`,
    successMessage: () => t`Withdrawal successful!`,
    validationSuite: userWithdrawParamsValidationSuite,
    onReset,
  })

  const withdrawal = {
    mode,
    amounts: toValue(params.amounts),
    decimals: toValue(params.decimals),
    isWrapped,
    maxLpAmount: toValue(params.maxLpAmount),
    slippage,
    ...('lpAmount' in params && { lpAmount: toValue(params.lpAmount) }),
    ...('tokenIndex' in params && { tokenIndex: toValue(params.tokenIndex) }),
  } as WithdrawMutation
  const unstakeAmount = unstake
    ? maybes([expectedLp, walletBalance], (expectedLp, balance) => {
        const burn = getMaximumWithdrawBurn(expectedLp, { mode, slippage })
        return decimalGreaterThan(burn, balance) ? decimalMinus(burn, balance) : undefined
      })
    : undefined
  const { mutate, error, isPending } = useChainedMutation(unstakeAmount && [unstakeLp, { lpAmount: unstakeAmount }], [
    withdrawLp,
    withdrawal,
  ])

  return { onSubmit: () => mutate(), error, isPending, unstakeAmount }
}
