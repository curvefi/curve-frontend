import { getCreateLoanImplementation } from '@/llamalend/queries/create-loan/create-loan-query.helpers'
import { parseRoute as parseRoute } from '@evm-ui/queries/router-api/utils'
import { notFalsy } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import type { Range } from '@ui/features/queries/util'
import type { CreateLoanDebtParams, CreateLoanDebtQuery } from '../../features/borrow/types'
import { createLoanQueryValidationSuite } from '../validation/borrow.validation'
import { getCreateLoanExpectedCollateralOptions } from './create-loan-expected-collateral.query'
import { getCreateLoanRouteMaxReceiveOptions } from './create-loan-max-receive.query'

type CreateLoanBandsResult = Range<number>

export const { invalidate: invalidateCreateLoanBands } = queryFactory({
  queryKey: ({
    chainId,
    marketId,
    userBorrowed = '0',
    userCollateral = '0',
    debt = '0',
    leverageEnabled,
    range,
    maxDebt,
    routeId,
  }: CreateLoanDebtParams) =>
    ({
      name: 'createLoanBands',
      chainId,
      marketId,
      userCollateral,
      userBorrowed,
      debt,
      leverageEnabled,
      range,
      maxDebt,
      routeId,
    }) as const,
  queryFn: async ({
    marketId,
    userCollateral = '0',
    debt = '0',
    leverageEnabled,
    range,
    routeId,
  }: CreateLoanDebtQuery): Promise<CreateLoanBandsResult> => {
    const [type, impl] = getCreateLoanImplementation(marketId, leverageEnabled)
    switch (type) {
      case 'zapV2':
        return (await impl.createLoanExpectedMetrics({ userCollateral, debt, range, ...parseRoute(routeId) })).bands
      case 'zapV0':
      case 'unleveraged':
        return impl.createLoanBands(userCollateral, debt, range)
    }
  },
  category: 'llamalend.createLoan',
  validationSuite: createLoanQueryValidationSuite({ requireDebt: true }),
  dependencies: params => [
    getCreateLoanRouteMaxReceiveOptions(params),
    ...notFalsy(params.leverageEnabled && getCreateLoanExpectedCollateralOptions(params)),
  ],
})
