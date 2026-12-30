import { getLoanImplementation } from '@/llamalend/queries/market/market.query-helpers'
import { getRepayExpectedBorrowedOptions } from '@/llamalend/queries/repay/repay-expected-borrowed.query'
import { useRepayIsApproved } from '@/llamalend/queries/repay/repay-is-approved.query'
import type { RepayParams, RepayQuery } from '@/llamalend/queries/validation/repay.types'
import { repayValidationSuite } from '@/llamalend/queries/validation/repay.validation'
import type { TGas } from '@curvefi/llamalend-api/lib/interfaces'
import { createApprovedEstimateGasHook } from '@evm-ui/queries/gas-info.query'
import { notFalsy } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import type { FieldsOrQueries } from '@ui/features/queries/util'
import { getRepayImplementation, isFullRepayFromDebtToken, isZapV2Repay } from './repay-query.helpers'

type GasEstimateParams = RepayParams & { isControllerApproved?: boolean }

const {
  useQuery: useRepayLoanEstimateGas,
  invalidate: invalidateRepayLoanEstimateGasQuery,
  getQueryOptions: getRepayLoanEstimateGasOptions,
} = queryFactory({
  queryKey: ({
    chainId,
    marketId,
    stateCollateral = '0',
    userBorrowed = '0',
    userAddress,
    isFull,
    slippage,
    routeId,
  }: GasEstimateParams) =>
    ({
      name: 'estimateGas.repay',
      chainId,
      marketId,
      userAddress,
      stateCollateral,
      userBorrowed,
      isFull,
      slippage,
      routeId,
    }) as const,
  queryFn: async ({
    marketId,
    stateCollateral,
    userBorrowed,
    isFull,
    userAddress,
    slippage,
    routeId,
  }: RepayQuery): Promise<TGas> => {
    const useFullRepay = isFullRepayFromDebtToken(isFull, stateCollateral)
    if (useFullRepay) {
      return await getLoanImplementation(marketId).estimateGas.fullRepay(userAddress)
    }
    const [type, impl, args] = getRepayImplementation(marketId, { stateCollateral, userBorrowed, routeId, slippage })
    switch (type) {
      case 'zapV2':
        return await impl.estimateGas.repay(...args)
      case 'deleverage':
        return await impl.estimateGas.repay(...args, +slippage)
      case 'unleveragedLend':
        return await impl.estimateGas.repay(...args)
      case 'unleveragedMint':
        return await impl.estimateGas.repay(...args)
    }
  },
  category: 'llamalend.repay',
  validationSuite: repayValidationSuite({
    requireLeverageSupported: false,
    validateMax: true,
    requireControllerApproval: true,
  }),
  dependencies: params => notFalsy(isZapV2Repay(params) && getRepayExpectedBorrowedOptions(params)),
})

const { useQuery: useRepayApproveGasEstimate, invalidate: invalidateRepayApproveGasEstimateQuery } = queryFactory({
  queryKey: ({
    chainId,
    marketId,
    stateCollateral = '0',
    userBorrowed = '0',
    userAddress,
    isFull,
    slippage,
    routeId,
  }: GasEstimateParams) =>
    ({
      name: 'estimateGas.repayApprove',
      chainId,
      marketId,
      userAddress,
      stateCollateral,
      userBorrowed,
      isFull,
      slippage,
      routeId,
    }) as const,
  queryFn: async ({
    marketId,
    stateCollateral,
    userBorrowed,
    isFull,
    userAddress,
    slippage,
    routeId,
  }: RepayQuery): Promise<TGas> => {
    const useFullRepay = isFullRepayFromDebtToken(isFull, stateCollateral)
    if (useFullRepay) {
      return await getLoanImplementation(marketId).estimateGas.fullRepayApprove(userAddress)
    }
    const [type, impl] = getRepayImplementation(marketId, { stateCollateral, userBorrowed, routeId, slippage })
    switch (type) {
      case 'zapV2':
      case 'deleverage':
        throw new Error(`estimateGas.repayApprove is not supported for ${type} repay`)
      case 'unleveragedMint':
        return await impl.estimateGas.repayApprove(userBorrowed)
      case 'unleveragedLend':
        return await impl.estimateGas.repayApprove(userBorrowed)
    }
  },
  category: 'llamalend.repay',
  validationSuite: repayValidationSuite({
    requireLeverageSupported: false,
    validateMax: true,
    requireControllerApproval: true,
  }),
  dependencies: params => notFalsy(isZapV2Repay(params) && getRepayExpectedBorrowedOptions(params)),
})

export const useRepayEstimateGas = createApprovedEstimateGasHook<FieldsOrQueries<GasEstimateParams>, TGas>({
  useIsApproved: useRepayIsApproved,
  useApproveEstimate: useRepayApproveGasEstimate,
  useActionEstimate: useRepayLoanEstimateGas,
})

export const invalidateRepayEstimateGasQueries = async (params: RepayParams) =>
  await Promise.all([invalidateRepayApproveGasEstimateQuery(params), invalidateRepayLoanEstimateGasQuery(params)])

export { getRepayLoanEstimateGasOptions }
