import { userDepositParamsValidationSuite } from '@/dex/features/deposit/deposit.validation'
import type { DepositParams, DepositQuery, UserDepositParams } from '@/dex/features/deposit/types'
import { requireLib } from '@evm-ui/features/connect-wallet'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import { createApprovedEstimateGasHook } from '@evm-ui/queries/gas-info.query'
import { depositAction } from '@ui/features/pool-forms/pool-form.utils'
import { useDepositIsApproved } from './deposit-approved.query'

const { useQuery: useDepositApproveEstimate } = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress, userAddress, stake, isWrapped, amounts }: UserDepositParams) =>
    ({ name: 'estimateGas.depositApprove', chainId, poolAddress, userAddress, stake, isWrapped, amounts }) as const,
  queryFn: async (params: DepositQuery) =>
    await requireLib('curveApi')
      .getPool(params.poolAddress)
      .estimateGas[`${depositAction(params)}Approve`](params.amounts),
  category: 'dex.pool',
  validationSuite: userDepositParamsValidationSuite,
})

const { useQuery: useDepositEstimate } = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress, userAddress, stake, isWrapped, slippage, amounts }: UserDepositParams) =>
    ({ name: 'estimateGas.deposit', chainId, poolAddress, userAddress, stake, isWrapped, slippage, amounts }) as const,
  queryFn: async (params: DepositQuery) =>
    await requireLib('curveApi')
      .getPool(params.poolAddress)
      .estimateGas[depositAction(params)](params.amounts, +params.slippage),
  category: 'dex.pool',
  validationSuite: userDepositParamsValidationSuite,
})

const useDepositEstimateGasQuery = createApprovedEstimateGasHook({
  useIsApproved: useDepositIsApproved,
  useApproveEstimate: useDepositApproveEstimate,
  useActionEstimate: useDepositEstimate,
})

export const useDepositEstimateGas = (params: DepositParams, enabled?: boolean) =>
  useDepositEstimateGasQuery(params, enabled)
