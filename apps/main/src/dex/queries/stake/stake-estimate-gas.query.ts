import { stakingValidationSuite, type StakingParams, type StakingQuery } from '@/dex/features/stake/stake.validation'
import { getPool } from '@/dex/pool.utils'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import { createApprovedEstimateGasHook, createEstimateGasHook } from '@evm-ui/queries/gas-info.query'
import { useStakeIsApproved } from './stake-approved.query'

const stakingGasQuery = ({ method }: { method: 'stakeApprove' | 'stake' | 'unstake' }) =>
  hydratedQueryFactory({
    queryKey: ({ chainId, poolAddress, userAddress, lpAmount }: StakingParams) =>
      ({ name: `estimateGas.${method}`, chainId, poolAddress, userAddress, lpAmount }) as const,
    queryFn: ({ poolAddress, lpAmount }: StakingQuery) => getPool(poolAddress).estimateGas[method](lpAmount),
    category: 'dex.pool',
    validationSuite: stakingValidationSuite,
  }).useQuery

export const useStakeEstimateGas = createApprovedEstimateGasHook({
  useIsApproved: useStakeIsApproved,
  useApproveEstimate: stakingGasQuery({ method: 'stakeApprove' }),
  useActionEstimate: stakingGasQuery({ method: 'stake' }),
})

export const useUnstakeEstimateGas = createEstimateGasHook(stakingGasQuery({ method: 'unstake' }))
