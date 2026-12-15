import { poolClaimValidationSuite } from '@/dex/features/claim/claim.validation'
import { getPool } from '@/dex/pool.utils'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import { createClaimEstimateGasHook } from '@evm-ui/queries/gas-info.query'
import type { UserPoolParams, UserPoolQuery } from '@evm-ui/queries/query-types'
import { usePoolClaimableCrv, usePoolClaimableRewards } from './pool-claimable.query'

const createClaimEstimate = (action: 'claimCrv' | 'claimRewards') =>
  hydratedQueryFactory({
    queryKey: ({ chainId, poolAddress, userAddress }: UserPoolParams) =>
      ({ name: `estimateGas.${action}`, chainId, poolAddress, userAddress }) as const,
    queryFn: async ({ poolAddress }: UserPoolQuery) => await getPool(poolAddress).estimateGas[action](),
    category: 'dex.pool',
    validationSuite: poolClaimValidationSuite,
  }).useQuery

export const usePoolClaimCrvEstimateGas = createClaimEstimateGasHook(
  usePoolClaimableCrv,
  createClaimEstimate('claimCrv'),
  amount => Number(amount) > 0,
)

export const usePoolClaimRewardsEstimateGas = createClaimEstimateGasHook(
  usePoolClaimableRewards,
  createClaimEstimate('claimRewards'),
  rewards => !!rewards?.some(({ amount }) => +amount > 0),
)
