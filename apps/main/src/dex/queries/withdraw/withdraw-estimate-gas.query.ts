import type { UserWithdrawParams, UserWithdrawQuery } from '@/dex/features/withdraw/types'
import { userWithdrawParamsValidationSuite } from '@/dex/features/withdraw/withdraw.validation'
import { getPool } from '@/dex/pool.utils'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import { createApprovedEstimateGasHook } from '@evm-ui/queries/gas-info.query'
import type { Decimal } from '@primitives/decimal.utils'
import { wrappedMethod } from '@ui/features/pool-forms/pool-form.utils'
import { constQ, type FieldsOrQueries } from '@ui/features/queries/util'
import { useWithdrawIsApproved } from './withdraw-approved.query'

type UnstakeAmount = { unstakeAmount: Decimal | undefined }

const { useQuery: useWithdrawApproveEstimate } = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress, userAddress, isWrapped, amounts, maxLpAmount, ...params }: UserWithdrawParams) =>
    ({
      name: 'estimateGas.withdrawApprove',
      chainId,
      poolAddress,
      userAddress,
      isWrapped,
      mode: params.mode,
      amounts,
      maxLpAmount,
      ...('lpAmount' in params && { lpAmount: params.lpAmount }),
      ...('tokenIndex' in params && { tokenIndex: params.tokenIndex }),
    }) as const,
  queryFn: async ({ poolAddress, isWrapped, amounts, ...params }: UserWithdrawQuery) => {
    if (isWrapped) return 0 // No zap approval transaction to estimate.
    const pool = getPool(poolAddress)
    switch (params.mode) {
      case 'balanced':
        return await pool.estimateGas.withdrawApprove(params.lpAmount)
      case 'unbalanced':
        return await pool.estimateGas.withdrawImbalanceApprove(amounts)
      case 'one-coin':
        return await pool.estimateGas.withdrawOneCoinApprove(params.lpAmount)
    }
  },
  category: 'dex.pool',
  validationSuite: userWithdrawParamsValidationSuite,
})

const { useQuery: useWithdrawEstimate } = hydratedQueryFactory({
  queryKey: ({
    chainId,
    poolAddress,
    userAddress,
    isWrapped,
    amounts,
    maxLpAmount,
    slippage,
    unstakeAmount,
    ...params
  }: UserWithdrawParams & UnstakeAmount) =>
    ({
      name: 'estimateGas.withdraw',
      chainId,
      poolAddress,
      userAddress,
      isWrapped,
      mode: params.mode,
      amounts,
      maxLpAmount,
      slippage,
      unstakeAmount,
      ...('lpAmount' in params && { lpAmount: params.lpAmount }),
      ...('tokenIndex' in params && { tokenIndex: params.tokenIndex }),
    }) as const,
  queryFn: async ({
    poolAddress,
    isWrapped,
    slippage,
    amounts,
    unstakeAmount,
    ...params
  }: UserWithdrawQuery & UnstakeAmount) => {
    const pool = getPool(poolAddress)
    if (unstakeAmount) return await pool.estimateGas.unstake(unstakeAmount)
    switch (params.mode) {
      case 'balanced':
        return await pool.estimateGas[`withdraw${wrappedMethod(isWrapped)}`](params.lpAmount, +slippage)
      case 'unbalanced':
        return await pool.estimateGas[`withdrawImbalance${wrappedMethod(isWrapped)}`](amounts, +slippage)
      case 'one-coin': {
        const { lpAmount, tokenIndex } = params
        return await pool.estimateGas[`withdrawOneCoin${wrappedMethod(isWrapped)}`](lpAmount, tokenIndex, +slippage)
      }
    }
  },
  category: 'dex.pool',
  validationSuite: userWithdrawParamsValidationSuite,
})

export const useWithdrawEstimateGas = createApprovedEstimateGasHook({
  useIsApproved: ({ unstakeAmount, ...params }: FieldsOrQueries<UserWithdrawParams> & UnstakeAmount, enabled) => {
    const approved = useWithdrawIsApproved(params, !unstakeAmount && enabled)
    // Unstaking needs no LP allowance. Check withdrawal approval once the LP is in the wallet.
    return unstakeAmount ? constQ(true) : approved
  },
  useApproveEstimate: useWithdrawApproveEstimate,
  useActionEstimate: useWithdrawEstimate,
})
