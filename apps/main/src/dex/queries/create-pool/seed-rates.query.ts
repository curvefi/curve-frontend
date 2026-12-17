import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import type { PoolParams, PoolQuery } from '@evm-ui/queries/query-types'
import { poolValidationSuite } from '@evm-ui/queries/validation/pool-validation'
import { queryFactory } from '@ui/features/queries/factory'
import { readContract } from '@wagmi/core'

// The SDK's metapool seed calculation assumes coin 0 always has a rate of 1.
export const { useQuery: useSeedRates } = queryFactory({
  queryKey: ({ chainId, poolAddress }: PoolParams) => ({ name: 'createPool.seedRates', chainId, poolAddress }) as const,
  queryFn: async ({ chainId, poolAddress }: PoolQuery) => {
    const rates = await readContract(requireWagmiConfig(), {
      chainId,
      address: poolAddress,
      abi: [
        {
          type: 'function',
          name: 'stored_rates',
          stateMutability: 'view',
          inputs: [],
          outputs: [{ type: 'uint256[]' }],
        },
      ],
      functionName: 'stored_rates',
    })
    return rates.map(rate => rate.toString())
  },
  validationSuite: poolValidationSuite,
  category: 'dex.createPool',
})
