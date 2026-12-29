import { useConfig } from 'wagmi'
import { getPool } from '@/dex/pool.utils'
import { invalidatePoolInfo, invalidateUserPoolInfo } from '@/dex/queries/invalidation'
import type { PoolTemplate } from '@curvefi/api/lib/pools'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import type { PoolParams, UserChainQuery, UserPoolQuery } from '@evm-ui/queries/query-types'
import {
  type EvmMutationOptions,
  type TransactionContext,
  type TransactionResult,
  useEvmMutation,
} from '@evm-ui/queries/useEvmMutation'
import type { Address } from '@primitives/address.utils'
import { assert } from '@primitives/objects.utils'
import type { SlippageParams } from '@ui/features/forms/slippage/slippage.utils'

type PoolContext = TransactionContext & { pool: PoolTemplate; userAddress: Address }

export type PoolMutationContext = UserChainQuery<number, Address | undefined> & PoolParams
export type PoolFormContext = UserPoolQuery<number, Address | undefined> & SlippageParams

type PoolMutationOptions<TVariables extends object, TParams extends PoolMutationContext> = Omit<
  EvmMutationOptions<TVariables & TParams, PoolContext, TransactionResult, TParams>,
  'buildContext'
>

export function usePoolMutation<TVariables extends object, TParams extends PoolMutationContext = PoolMutationContext>({
  syncWithChain,
  ...options
}: PoolMutationOptions<TVariables, TParams>) {
  const config = useConfig()

  return useEvmMutation<TVariables, PoolContext, TransactionResult, TParams>({
    ...options,
    buildContext: ({ poolAddress, userAddress }, baseContext) => ({
      ...baseContext,
      pool: getPool(assert(poolAddress, 'Missing pool address')),
      userAddress: assert(userAddress, 'Missing userAddress'),
    }),
    syncWithChain: async (data, receipt, variables, context) => {
      const { userAddress, pool } = context
      const { chainId, poolAddress } = variables
      await Promise.allSettled([
        invalidatePoolInfo({ chainId, poolAddress }),
        invalidateUserPoolInfo({ chainId, poolAddress, userAddress }),
        invalidateTokenBalances(config, {
          chainId,
          userAddress,
          tokenAddresses: [pool.lpToken, ...pool.underlyingCoinAddresses, ...pool.wrappedCoinAddresses] as Address[],
        }),
      ])
      await syncWithChain?.(data, receipt, variables, context)
    },
  })
}
