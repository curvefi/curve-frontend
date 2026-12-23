import { useMemo } from 'react'
import { getControllerAddress, getMarket, getZapAddress, isLendMarket, tryGetMarket } from '@/llamalend/llama.utils'
import { getCreateLoanImplementation } from '@/llamalend/queries/create-loan/create-loan-query.helpers'
import { pickMaxDebtQuery } from '@/llamalend/queries/llamma-query.helpers'
import { getRouteById } from '@evm-ui/queries/router-api/query'
import { getExpectedFn } from '@evm-ui/queries/router-api/utils'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { assert } from '@primitives/objects.utils'
import type { RouteProvider } from '@primitives/router.utils'
import { pickQuery } from '@ui/features/queries/combine'
import { queryFactory } from '@ui/features/queries/factory'
import { useQueries } from '@ui/features/queries/query-hooks'
import { decimal } from '@ui/lib/decimal'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'
import type { CreateLoanFormQuery } from '../../features/borrow/types'
import { createLoanQueryValidationSuite } from '../validation/borrow.validation'

type CreateLoanMaxReceiveQuery = Omit<CreateLoanFormQuery, 'userCollateral' | 'debt' | 'routeId'> & {
  userCollateral: Decimal
  userAddress: Address
  routeProvider: RouteProvider | null
}
type CreateLoanMaxReceiveQueryParams = FieldsOf<CreateLoanMaxReceiveQuery>

export type CreateLoanMaxReceiveParams = Omit<CreateLoanMaxReceiveQueryParams, 'routeProvider'> & {
  allowedRouteProviders?: readonly RouteProvider[] | undefined
}

type CreateLoanMaxReceiveResult = {
  maxDebt: Decimal
  routeProvider?: RouteProvider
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
    routeProvider,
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
      routeProvider,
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
    routeProvider: maybeRouteProvider,
  }: CreateLoanMaxReceiveQuery): Promise<CreateLoanMaxReceiveResult> => {
    const market = getMarket(marketId)
    const [type, impl] = getCreateLoanImplementation(market, leverageEnabled)
    switch (type) {
      case 'zapV2': {
        const routeProvider = assert(maybeRouteProvider, 'No router enabled')
        const zapAddress = getZapAddress(market)
        const getExpected = getExpectedFn({
          chainId,
          router: routeProvider,
          userAddress,
          zapAddress,
          controllerAddress: getControllerAddress(market),
          slippage,
        })
        const result = await impl.createLoanMaxRecv({ userCollateral, range, getExpected })
        return { routeProvider, ...convertNumbers(result) }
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
  validationSuite: createValidationSuite((params: CreateLoanMaxReceiveQueryParams) => {
    createLoanQueryValidationSuite({
      requireDebt: false,
      requireCollateral: true,
      requireMaxDebt: false,
      requireLeverageEnabled: false,
      ignoreMaxCollateral: true, // allow users to calculate max receive before they have collateral
    }).run(params)

    // Unleveraged Lend previews need a wallet because V1 reads the user's position and V2 resolves the signer.
    // Mint and leveraged previews can still run while disconnected.
    // TODO: Remove this check once @curvefi/llamalend-api supports disconnected createLoanMaxRecv on both versions.
    userAddressValidationGroup({
      userAddress: params.userAddress,
      required: !params.leverageEnabled && isLendMarket(tryGetMarket(params.marketId)),
    })
  }),
})

export const createLoanRouteMaxReceiveKey = (params: CreateLoanMaxReceiveParams & { routeId?: string | null }) =>
  createLoanProviderMaxReceiveKey({
    ...params,
    routeProvider: params.routeId ? getRouteById(params.routeId).router : null,
  })

const getMaxReceiveProviders = ({ marketId, leverageEnabled, allowedRouteProviders }: CreateLoanMaxReceiveParams) => {
  if (!marketId || leverageEnabled == null) return []
  const [type] = getCreateLoanImplementation(marketId, leverageEnabled)
  return type === 'zapV2' ? (allowedRouteProviders ?? []) : [null]
}

export const useCreateLoanMaxReceiveQueries = (params: CreateLoanMaxReceiveParams) =>
  useQueries({
    queries: useMemo(
      () =>
        getMaxReceiveProviders(params).map(routeProvider =>
          getCreateLoanMaxReceiveOptions({ ...params, routeProvider }),
        ),
      [params],
    ),
    combine: results => pickQuery(results, pickMaxDebtQuery),
  })

export const invalidateCreateLoanMaxReceive = async (params: CreateLoanMaxReceiveParams) =>
  await Promise.all(
    getMaxReceiveProviders(params).map(routeProvider =>
      invalidateCreateLoanProviderMaxReceive({ ...params, routeProvider }),
    ),
  )
