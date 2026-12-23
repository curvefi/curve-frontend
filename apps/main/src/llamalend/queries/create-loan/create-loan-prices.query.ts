import { getCreateLoanImplementation } from '@/llamalend/queries/create-loan/create-loan-query.helpers'
import { parseRoute as parseRoute } from '@evm-ui/queries/router-api/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { notFalsy } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { type FieldsOf } from '@ui/lib/validation/types'
import type { CreateLoanDebtQuery } from '../../features/borrow/types'
import { createLoanQueryValidationSuite } from '../validation/borrow.validation'
import { getCreateLoanExpectedCollateralOptions } from './create-loan-expected-collateral.query'
import { getCreateLoanRouteMaxReceiveOptions } from './create-loan-max-receive.query'

type CreateLoanPricesReceiveParams = FieldsOf<CreateLoanDebtQuery>

type CreateLoanPricesResult = [Decimal, Decimal]
const convertNumbers = (prices: string[]) => [prices[0], prices[1]] as CreateLoanPricesResult

export const { useQuery: useCreateLoanPrices, invalidate: invalidateCreateLoanPrices } = queryFactory({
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
  }: CreateLoanPricesReceiveParams) =>
    ({
      name: 'createLoanPrices',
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
  }: CreateLoanDebtQuery): Promise<CreateLoanPricesResult> => {
    const [type, impl] = getCreateLoanImplementation(marketId, leverageEnabled)
    switch (type) {
      case 'zapV2':
        return (await impl.createLoanExpectedMetrics({ userCollateral, debt, range, ...parseRoute(routeId) }))
          .prices as [Decimal, Decimal]
      case 'zapV0':
      case 'unleveraged':
        return convertNumbers(await impl.createLoanPrices(userCollateral, debt, range))
    }
  },
  category: 'llamalend.createLoan',
  validationSuite: createLoanQueryValidationSuite({ requireDebt: true, ignoreMaxCollateral: true }),
  dependencies: params => [
    getCreateLoanRouteMaxReceiveOptions(params),
    ...notFalsy(params.leverageEnabled && getCreateLoanExpectedCollateralOptions(params)),
  ],
})
