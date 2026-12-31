import { getMarket } from '@/llamalend/llama.utils'
import { getCreateLoanExpectedCollateralOptions } from '@/llamalend/queries/create-loan/create-loan-expected-collateral.query'
import { getCreateLoanImplementation } from '@/llamalend/queries/create-loan/create-loan-query.helpers'
import type { IChainId, TGas } from '@curvefi/llamalend-api/lib/interfaces'
import { createApprovedEstimateGasHook } from '@evm-ui/queries/gas-info.query'
import { parseMutationRoute } from '@evm-ui/queries/router-api/utils'
import { notFalsy } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import type { FieldsOrQueries } from '@ui/features/queries/util'
import { type FieldsOf } from '@ui/lib/validation/types'
import type { CreateLoanFormQuery } from '../../features/borrow/types'
import { createLoanQueryValidationSuite } from '../validation/borrow.validation'
import { useCreateLoanIsApproved } from './create-loan-approved.query'
import { getCreateLoanRouteMaxReceiveOptions } from './create-loan-max-receive.query'

type CreateLoanEstimateGasQuery<T = IChainId> = CreateLoanFormQuery<T>
type GasEstimateParams<T = IChainId> = FieldsOf<CreateLoanEstimateGasQuery<T>> & { isControllerApproved?: boolean }

const { useQuery: useCreateLoanApproveEstimateGas, invalidate: invalidateCreateLoanApproveEstimateGasQuery } =
  queryFactory({
    queryKey: ({ chainId, marketId, userBorrowed = '0', userCollateral = '0', leverageEnabled }: GasEstimateParams) =>
      ({
        name: 'estimateGas.createLoanApprove',
        chainId,
        marketId,
        userBorrowed,
        userCollateral,
        leverageEnabled,
      }) as const,
    queryFn: async ({ marketId, userCollateral = '0', leverageEnabled }: CreateLoanEstimateGasQuery) => {
      const [type, impl] = getCreateLoanImplementation(marketId, leverageEnabled)
      switch (type) {
        case 'zapV2':
          return await impl.estimateGas.createLoanApprove({ userCollateral })
        case 'zapV0':
        case 'unleveraged':
          return await impl.estimateGas.createLoanApprove(userCollateral)
      }
    },
    category: 'llamalend.createLoan',
    validationSuite: createLoanQueryValidationSuite({
      requireDebt: false,
      requireCollateral: true,
      requireControllerApproval: true,
    }),
    dependencies: params => [getCreateLoanRouteMaxReceiveOptions(params)],
  })

const {
  useQuery: useCreateLoanEstimateGasQuery,
  invalidate: invalidateCreateLoanEstimateGasQuery,
  getQueryOptions: getCreateLoanEstimateGasOptions,
} = queryFactory({
  queryKey: ({
    chainId,
    marketId,
    userBorrowed = '0',
    userCollateral = '0',
    debt = '0',
    leverageEnabled,
    range,
    slippage,
    routeId,
  }: GasEstimateParams) =>
    ({
      name: 'estimateGas.createLoan',
      chainId,
      marketId,
      userBorrowed,
      userCollateral,
      debt,
      leverageEnabled,
      range,
      slippage,
      routeId,
    }) as const,
  queryFn: async ({
    marketId,
    userCollateral = '0',
    debt = '0',
    leverageEnabled,
    range,
    slippage,
    routeId,
  }: CreateLoanEstimateGasQuery): Promise<TGas> => {
    const market = getMarket(marketId)
    const [type, impl] = getCreateLoanImplementation(market, leverageEnabled)
    switch (type) {
      case 'zapV2':
        return await impl.estimateGas.createLoan({
          userCollateral,
          debt,
          range,
          ...parseMutationRoute(market, { routeId, slippage, isRepay: false }),
        })
      case 'zapV0':
        return await impl.estimateGas.createLoan(userCollateral, debt, range, +slippage)
      case 'unleveraged':
        return await impl.estimateGas.createLoan(userCollateral, debt, range)
    }
  },
  category: 'llamalend.createLoan',
  validationSuite: createLoanQueryValidationSuite({
    requireDebt: true,
    requireCollateral: true,
    requireControllerApproval: true,
  }),
  dependencies: params => [
    getCreateLoanRouteMaxReceiveOptions(params),
    ...notFalsy(params.leverageEnabled && getCreateLoanExpectedCollateralOptions(params)),
  ],
})

export const useCreateLoanEstimateGas = createApprovedEstimateGasHook<FieldsOrQueries<GasEstimateParams>, TGas>({
  useIsApproved: useCreateLoanIsApproved,
  useApproveEstimate: useCreateLoanApproveEstimateGas,
  useActionEstimate: useCreateLoanEstimateGasQuery,
})

export const invalidateCreateLoanEstimateGasQueries = async (params: GasEstimateParams) =>
  await Promise.all([invalidateCreateLoanApproveEstimateGasQuery(params), invalidateCreateLoanEstimateGasQuery(params)])

export { getCreateLoanEstimateGasOptions }
