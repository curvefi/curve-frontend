import { useMemo } from 'react'
import { getControllerAddress, getMarket, getZapAddress } from '@/llamalend/llama.utils'
import { getCreateLoanImplementation } from '@/llamalend/queries/create-loan/create-loan-query.helpers'
import { pickMaxDebtQuery } from '@/llamalend/queries/llamma-query.helpers'
import { getRouteById } from '@evm-ui/queries/router-api/query'
import { getExpectedFn } from '@evm-ui/queries/router-api/utils'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { assert } from '@primitives/objects.utils'
import type { RouteProvider } from '@primitives/router.utils'
import { pickQuery } from '@ui/features/queries/combine'
import { queryFactory } from '@ui/features/queries/factory'
import { useQueries } from '@ui/features/queries/query-hooks'
import { decimal } from '@ui/lib/decimal'
import { type FieldsOf } from '@ui/lib/validation/types'
import type { CreateLoanFormQuery } from '../../features/borrow/types'
import { createLoanQueryValidationSuite } from '../validation/borrow.validation'

type CreateLoanMaxReceiveQuery = Omit<CreateLoanFormQuery, 'userCollateral' | 'debt' | 'routeId'> & {
  userCollateral: Decimal
  userAddress: Address
  router: RouteProvider | null
}
type CreateLoanMaxReceiveQueryParams = FieldsOf<CreateLoanMaxReceiveQuery>

export type CreateLoanMaxReceiveParams = Omit<CreateLoanMaxReceiveQueryParams, 'router'> & {
  leverageProviders?: readonly RouteProvider[] | undefined
}

type CreateLoanMaxReceiveResult = {
  maxDebt: Decimal
  router?: RouteProvider
  maxTotalCollateral?: Decimal
  maxLeverage?: Decimal
  userCollateral?: Decimal
  collateralFromUserBorrowed?: Decimal
  collateralFromMaxDebt?: Decimal
  avgPrice?: Decimal
}

const convertNumbers = ({
  maxDebt,
  maxLeverage,
  maxTotalCollateral,
  avgPrice,
  userCollateral,
  collateralFromUserBorrowed,
  collateralFromMaxDebt,
}: { [K in keyof CreateLoanMaxReceiveResult]: string }) => ({
  maxDebt: maxDebt as Decimal,
  maxLeverage: decimal(maxLeverage),
  maxTotalCollateral: decimal(maxTotalCollateral),
  avgPrice: decimal(avgPrice),
  userCollateral: decimal(userCollateral),
  collateralFromUserBorrowed: decimal(collateralFromUserBorrowed),
  collateralFromMaxDebt: decimal(collateralFromMaxDebt),
})

const {
  queryKey: createLoanProviderMaxReceiveKey,
  getQueryOptions: getCreateLoanMaxReceiveOptions,
  invalidate: invalidateCreateLoanProviderMaxReceive,
} = queryFactory({
  queryKey: ({
    chainId,
    marketId,
    userAddress,
    userBorrowed = `0`,
    userCollateral = `0`,
    range,
    leverageEnabled,
    slippage,
    router,
  }: CreateLoanMaxReceiveQueryParams) =>
    ({
      name: 'createLoanMaxRecv',
      chainId,
      marketId,
      userAddress,
      userBorrowed,
      userCollateral,
      range,
      leverageEnabled,
      slippage,
      router,
    }) as const,
  queryFn: async ({
    chainId,
    marketId,
    userAddress,
    userBorrowed = `0`,
    userCollateral = `0`,
    range,
    leverageEnabled,
    slippage,
    router: routerProvider,
  }: CreateLoanMaxReceiveQuery): Promise<CreateLoanMaxReceiveResult> => {
    const market = getMarket(marketId)
    const [type, impl] = getCreateLoanImplementation(market, leverageEnabled)
    switch (type) {
      case 'zapV2': {
        const router = assert(routerProvider, 'No router enabled')
        const zapAddress = getZapAddress(market)
        const getExpected = getExpectedFn({
          chainId,
          router,
          userAddress,
          zapAddress,
          controllerAddress: getControllerAddress(market),
          slippage,
        })
        const result = await impl.createLoanMaxRecv({ userCollateral, range, getExpected })
        return { router, ...convertNumbers(result) }
      }
      case 'zapV0': {
        assert(!+userBorrowed, `userBorrowed must be 0 for non-leverage mint markets`)
        const result = await impl.createLoanMaxRecv(userCollateral, range)
        const { maxBorrowable, maxCollateral } = result // leverage and routeIdx fields are unused
        return convertNumbers({ maxDebt: maxBorrowable, maxTotalCollateral: maxCollateral })
      }
      case 'unleveraged':
        return convertNumbers({ maxDebt: await impl.createLoanMaxRecv(userCollateral, range) })
    }
  },
  category: 'llamalend.createLoan',
  validationSuite: createLoanQueryValidationSuite({
    requireDebt: false,
    requireCollateral: true,
    requireMaxDebt: false,
    requireLeverageEnabled: false,
    ignoreMaxCollateral: true, // allow users to calculate max receive before they have collateral
  }),
})

export const createLoanRouteMaxReceiveKey = (params: CreateLoanMaxReceiveParams & { routeId?: string | null }) =>
  createLoanProviderMaxReceiveKey({ ...params, router: params.routeId ? getRouteById(params.routeId).router : null })

const getMaxReceiveProviders = ({ marketId, leverageEnabled, leverageProviders }: CreateLoanMaxReceiveParams) => {
  if (!marketId || leverageEnabled == null) return []
  const [type] = getCreateLoanImplementation(marketId, leverageEnabled)
  return type === 'zapV2' ? (leverageProviders ?? []) : [null]
}

export const useCreateLoanMaxReceiveQueries = (params: CreateLoanMaxReceiveParams) =>
  useQueries({
    queries: useMemo(
      () => getMaxReceiveProviders(params).map(router => getCreateLoanMaxReceiveOptions({ ...params, router })),
      [params],
    ),
    combine: results => pickQuery(results, pickMaxDebtQuery),
  })

export const invalidateCreateLoanMaxReceive = async (params: CreateLoanMaxReceiveParams) =>
  await Promise.all(
    getMaxReceiveProviders(params).map(router => invalidateCreateLoanProviderMaxReceive({ ...params, router })),
  )
