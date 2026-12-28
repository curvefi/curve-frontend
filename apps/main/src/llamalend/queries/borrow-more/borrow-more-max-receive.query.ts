import { useMemo } from 'react'
import { getControllerAddress, getMarket, getZapAddress } from '@/llamalend/llama.utils'
import { getBorrowMoreImplementation } from '@/llamalend/queries/borrow-more/borrow-more-query.helpers'
import { pickMaxDebtQuery } from '@/llamalend/queries/llamma-query.helpers'
import type { BorrowMoreQuery } from '@/llamalend/queries/validation/borrow-more.validation'
import { borrowMoreValidationGroup } from '@/llamalend/queries/validation/borrow-more.validation'
import { getExpectedFn } from '@evm-ui/queries/router-api/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { assert } from '@primitives/objects.utils'
import type { RouteProvider } from '@primitives/router.utils'
import { pickQuery } from '@ui/features/queries/combine'
import { queryFactory } from '@ui/features/queries/factory'
import { useQueries } from '@ui/features/queries/query-hooks'
import { decimal } from '@ui/lib/decimal'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'

type BorrowMoreMaxReceiveResult = {
  maxDebt: Decimal
  routeProvider?: RouteProvider
  maxTotalCollateral?: Decimal
  userCollateral?: Decimal
  collateralFromUserBorrowed?: Decimal
  collateralFromMaxDebt?: Decimal
  avgPrice?: Decimal
}

type BorrowMoreMaxReceiveQuery<ChainId = number> = BorrowMoreQuery<ChainId> & { routeProvider: RouteProvider | null }
type BorrowMoreMaxReceiveQueryParams<ChainId = number> = FieldsOf<BorrowMoreMaxReceiveQuery<ChainId>>

export type BorrowMoreMaxReceiveParams<ChainId = number> = Omit<
  BorrowMoreMaxReceiveQueryParams<ChainId>,
  'routeProvider'
> & { allowedRouteProviders?: readonly RouteProvider[] | undefined }

const castFieldsToDecimal = ({
  maxDebt,
  maxTotalCollateral,
  userCollateral: userCollateralReceive,
  collateralFromUserBorrowed,
  collateralFromMaxDebt,
  avgPrice,
}: {
  maxDebt: string
  maxTotalCollateral: string
  userCollateral: string
  collateralFromUserBorrowed: string
  collateralFromMaxDebt: string
  avgPrice: string
}) => ({
  maxDebt: maxDebt as Decimal,
  maxTotalCollateral: decimal(maxTotalCollateral),
  userCollateral: decimal(userCollateralReceive),
  collateralFromUserBorrowed: decimal(collateralFromUserBorrowed),
  collateralFromMaxDebt: decimal(collateralFromMaxDebt),
  avgPrice: decimal(avgPrice),
})

const { getQueryOptions: getBorrowMoreMaxReceiveOptions, invalidate: invalidateBorrowMoreProviderMaxReceive } =
  queryFactory({
    queryKey: ({
      chainId,
      marketId,
      userAddress,
      userCollateral = '0',
      userBorrowed = '0',
      leverageEnabled,
      slippage,
      routeProvider,
    }: BorrowMoreMaxReceiveQueryParams) =>
      ({
        name: 'borrowMoreMaxRecv',
        chainId,
        marketId,
        userAddress,
        userCollateral,
        userBorrowed,
        leverageEnabled,
        slippage,
        routeProvider,
      }) as const,
    queryFn: async ({
      marketId,
      userCollateral = '0',
      leverageEnabled,
      chainId,
      userAddress,
      slippage,
      routeProvider: maybeRouteProvider,
    }: BorrowMoreMaxReceiveQuery): Promise<BorrowMoreMaxReceiveResult> => {
      const market = getMarket(marketId)
      const [type, impl] = getBorrowMoreImplementation(market, leverageEnabled)
      switch (type) {
        case 'zapV2': {
          const routeProvider = assert(maybeRouteProvider, 'No router enabled')
          const zapAddress = getZapAddress(market)
          const getExpected = getExpectedFn({
            chainId,
            userAddress,
            zapAddress,
            controllerAddress: getControllerAddress(market),
            slippage,
            router: routeProvider,
          })
          const result = await impl.borrowMoreMaxRecv({ userCollateral, address: userAddress, getExpected })
          return { routeProvider, ...castFieldsToDecimal(result) }
        }
        case 'unleveraged':
          return { maxDebt: (await impl.borrowMoreMaxRecv(userCollateral)) as Decimal }
      }
    },
    category: 'llamalend.borrowMore',
    validationSuite: createValidationSuite((params: BorrowMoreMaxReceiveQueryParams) =>
      borrowMoreValidationGroup(params, {
        requireLeverageEnabled: false,
        requireDebt: false,
        requireMaxDebt: false,
        ignoreMaxDebt: true,
      }),
    ),
  })

const getMaxReceiveProviders = ({ marketId, leverageEnabled, allowedRouteProviders }: BorrowMoreMaxReceiveParams) => {
  if (!marketId) return []
  const [type] = getBorrowMoreImplementation(marketId, leverageEnabled)
  return type === 'zapV2' ? (allowedRouteProviders ?? []) : [null]
}

export const useBorrowMoreMaxReceiveQueries = (params: BorrowMoreMaxReceiveParams) =>
  useQueries({
    queries: useMemo(
      () =>
        getMaxReceiveProviders(params).map(routeProvider =>
          getBorrowMoreMaxReceiveOptions({ ...params, routeProvider }),
        ),
      [params],
    ),
    combine: results => pickQuery(results, pickMaxDebtQuery),
  })

export const invalidateBorrowMoreMaxReceive = async (params: BorrowMoreMaxReceiveParams) =>
  await Promise.all(
    getMaxReceiveProviders(params).map(routeProvider =>
      invalidateBorrowMoreProviderMaxReceive({ ...params, routeProvider }),
    ),
  )
