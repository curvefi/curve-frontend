import { stakingValidationSuite, type StakingParams, type StakingQuery } from '@/dex/features/stake/stake.validation'
import { getPool } from '@/dex/pool.utils'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'

export const {
  useQuery: useStakeIsApproved,
  fetchQuery: fetchStakeIsApproved,
  invalidate: invalidateStakeIsApproved,
} = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress, userAddress, lpAmount }: StakingParams) =>
    ({ name: 'stakeIsApproved', chainId, poolAddress, userAddress, lpAmount }) as const,
  queryFn: ({ poolAddress, lpAmount }: StakingQuery) => getPool(poolAddress).stakeIsApproved(lpAmount),
  category: 'dex.pool',
  validationSuite: stakingValidationSuite,
})
