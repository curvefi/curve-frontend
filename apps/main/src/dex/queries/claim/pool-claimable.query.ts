import { getPool } from '@/dex/pool.utils'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { UserPoolParams, UserPoolQuery } from '@evm-ui/queries/query-types'
import { userPoolValidationSuite } from '@evm-ui/queries/validation/user-pool-validation'
import { isValidAddress } from '@evm-ui/utils'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { ZERO } from '@ui/lib/decimal'

export const { useQuery: usePoolClaimableCrv, invalidate: invalidatePoolClaimableCrv } = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress, userAddress }: UserPoolParams) =>
    ({ name: 'poolClaimableCrv', chainId, poolAddress, userAddress }) as const,
  queryFn: async ({ poolAddress, userAddress }: UserPoolQuery) => {
    const pool = getPool(poolAddress)
    return isValidAddress(pool.gauge.address) && !pool.rewardsOnly()
      ? ((await pool.claimableCrv(userAddress)) as Decimal)
      : ZERO
  },
  category: 'dex.user',
  validationSuite: userPoolValidationSuite,
})

export const { useQuery: usePoolClaimableRewards, invalidate: invalidatePoolClaimableRewards } = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress, userAddress }: UserPoolParams) =>
    ({ name: 'poolClaimableRewards', chainId, poolAddress, userAddress }) as const,
  queryFn: async ({ poolAddress, userAddress }: UserPoolQuery) => {
    const pool = getPool(poolAddress)
    return isValidAddress(pool.gauge.address)
      ? ((await pool.claimableRewards(userAddress)) as { token: Address; symbol: string; amount: Decimal }[])
      : []
  },
  category: 'dex.user',
  validationSuite: userPoolValidationSuite,
})
