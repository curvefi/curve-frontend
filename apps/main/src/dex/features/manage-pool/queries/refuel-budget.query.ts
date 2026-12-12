import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import type { PoolParams, PoolQuery } from '@evm-ui/queries/query-types'
import { poolValidationSuite } from '@evm-ui/queries/validation/pool-validation'
import { DEFAULT_DECIMALS } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { fromWei } from '@ui/lib/decimal'
import { multicall } from '@wagmi/core'
import { refuelPoolAbi } from '../abi'

export const { useQuery: useRefuelBudget } = queryFactory({
  queryKey: ({ chainId, poolAddress }: PoolParams) =>
    ({ name: 'pool.refuelBudget', version: 2, chainId, poolAddress }) as const,
  queryFn: async ({ chainId, poolAddress }: PoolQuery) => {
    const pool = { abi: refuelPoolAbi, address: poolAddress }
    const [shares, duration, maxRatio] = await multicall(requireWagmiConfig(), {
      chainId,
      allowFailure: false,
      contracts: [
        { ...pool, functionName: 'donation_shares' },
        { ...pool, functionName: 'donation_duration' },
        { ...pool, functionName: 'donation_shares_max_ratio' },
      ],
    })
    return {
      shares: fromWei(shares, DEFAULT_DECIMALS),
      duration: fromWei(duration, 0),
      maxRatio: fromWei(maxRatio, DEFAULT_DECIMALS),
    }
  },
  validationSuite: poolValidationSuite,
  category: 'dex.pool',
})
