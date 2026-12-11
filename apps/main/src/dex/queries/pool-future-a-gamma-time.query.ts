import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import type { PoolParams, PoolQuery } from '@evm-ui/queries/query-types'
import { poolValidationSuite } from '@evm-ui/queries/validation/pool-validation'
import { queryFactory } from '@ui/features/queries/factory'
import { fromWei } from '@ui/lib/decimal'
import { readContract } from '@wagmi/core'

/** Curve's public API doesn't expose future_A_gamma_time, so we read it from the pool contract. */
export const { useQuery: usePoolFutureAGammaTime, invalidate: invalidatePoolFutureAGammaTime } = queryFactory({
  queryKey: ({ chainId, poolAddress }: PoolParams) =>
    ({ name: 'pool.futureAGammaTime', chainId, poolAddress }) as const,
  queryFn: async ({ chainId, poolAddress }: PoolQuery) => {
    const timestamp = await readContract(requireWagmiConfig(), {
      chainId,
      address: poolAddress,
      abi: [
        {
          type: 'function',
          name: 'future_A_gamma_time',
          stateMutability: 'view',
          inputs: [],
          outputs: [{ type: 'uint256' }],
        },
      ],
      functionName: 'future_A_gamma_time',
    })
    return fromWei(timestamp, 0) // The timestamp is already in whole seconds.
  },
  validationSuite: poolValidationSuite,
  category: 'dex.pool',
})
