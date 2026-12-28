import { skipWhen, test } from 'vest'
import { isRouteProviderRequired, tryGetMarket } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { getRepayImplementationType } from '@/llamalend/queries/repay/repay-query.helpers'
import {
  validateControllerApproval,
  validateIsFull,
  validateLeverageSupported,
  validateZapV2,
  validateMaxBorrowed,
  validateMaxStateCollateral,
  validateRoute,
  validateRouteCalldata,
  validateRouteProvider,
} from '@/llamalend/queries/validation/borrow-fields.validation'
import type { RepayFormData, RepayParams } from '@/llamalend/queries/validation/repay.types'
import { userMarketValidationSuite } from '@evm-ui/queries/validation/user-market-validation'
import type { Decimal } from '@primitives/decimal.utils'
import type { Nullish } from '@primitives/objects.utils'
import type { RouteProvider } from '@primitives/router.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'
import { type FieldsOf } from '@ui/lib/validation/types'

const validateRepayCollateralField = (stateCollateral: Decimal | Nullish): void => {
  skipWhen(stateCollateral == null, () => {
    test('stateCollateral', `Collateral amount must be a non-negative number`, () => {
      enforce(stateCollateral).isDecimal().gte(0)
    })
  })
}

const validateRepayBorrowedField = (userBorrowed: Decimal | Nullish): void => {
  skipWhen(userBorrowed == null, () =>
    test('userBorrowed', 'Borrow amount must be a non-negative number', () => {
      enforce(userBorrowed).isDecimal().gte(0)
    }),
  )
}

/** Require either amount and attach errors to both fields so the active, touched input shows them inline. */
const validateRepayHasValue = (stateCollateral: Decimal | Nullish, userBorrowed: Decimal | Nullish) =>
  ['stateCollateral', 'userBorrowed'].forEach(field =>
    test(field, 'Enter an amount to repay', () => {
      enforce(+(stateCollateral ?? '0') > 0 || +(userBorrowed ?? '0') > 0).isTruthy()
    }),
  )

const validateRepayFieldsForMarket = (
  marketId: MarketTemplate | string | Nullish,
  stateCollateral: Decimal | Nullish,
  userBorrowed: Decimal | Nullish,
  routeId: string | Nullish,
  allowedRouteProviders: readonly RouteProvider[] | undefined,
  requireRouteProvider: boolean,
) => {
  const market = tryGetMarket(marketId)
  skipWhen(!market, () => {
    // Get the implementation to validate fields according to market capabilities. Default to 0 just like the queries
    const type =
      market &&
      getRepayImplementationType(market, { stateCollateral: stateCollateral ?? '0', userBorrowed: userBorrowed ?? '0' })
    const swapRequired = stateCollateral || routeId
    validateRoute(routeId, !!(type && swapRequired && isRouteProviderRequired(type)))
    validateRouteCalldata(routeId, market)
    if (requireRouteProvider) validateRouteProvider(routeId, allowedRouteProviders, type === 'zapV2')

    skipWhen(!['deleverage', 'zapV2', null, undefined].includes(type), () => {
      test('userBorrowed', `Borrow amount is not supported for repay ${type}`, () => {
        enforce(+(userBorrowed ?? '0')).equals(0)
      })
    })
  })
}

const repayValidationGroup = (
  marketId: MarketTemplate | string | Nullish,
  {
    stateCollateral,
    userBorrowed,
    routeId,
    isFull,
    maxStateCollateral,
    maxBorrowed,
    isControllerApproved,
  }: FieldsOf<RepayFormData & { isControllerApproved: boolean }>,
  {
    requireLeverageSupported,
    validateMax,
    requireMax = validateMax,
    allowedRouteProviders,
    requireRouteProvider = false,
    requireControllerApproval = false,
    requireIsFull = true,
  }: {
    requireLeverageSupported: boolean
    validateMax: boolean
    requireMax?: boolean
    allowedRouteProviders?: readonly RouteProvider[]
    requireRouteProvider?: boolean
    requireControllerApproval?: boolean
    requireIsFull?: boolean
  },
) => {
  const market = tryGetMarket(marketId)
  validateRepayCollateralField(stateCollateral)
  validateRepayBorrowedField(userBorrowed)
  validateRepayHasValue(stateCollateral, userBorrowed)
  validateRepayFieldsForMarket(
    market,
    stateCollateral,
    userBorrowed,
    routeId,
    allowedRouteProviders,
    requireRouteProvider,
  )
  validateLeverageSupported(market, { required: requireLeverageSupported })
  if (requireIsFull) validateIsFull(isFull)
  validateControllerApproval(isControllerApproved, { required: requireControllerApproval })

  skipWhen(!validateMax, () => {
    validateMaxBorrowed(userBorrowed, { label: `repay amount`, maxBorrowed, required: requireMax })
    validateMaxStateCollateral(stateCollateral, maxStateCollateral, { required: requireMax })
  })
}

export const repayValidationSuite = (options: {
  requireLeverageSupported: boolean
  validateMax: boolean
  requireZapV2?: boolean
  requireControllerApproval?: boolean
  requireIsFull?: boolean
  allowedRouteProviders?: readonly RouteProvider[]
}) => {
  const {
    requireLeverageSupported,
    validateMax,
    requireZapV2 = requireLeverageSupported,
    requireControllerApproval = false,
    requireIsFull = true,
    allowedRouteProviders,
  } = options
  return createValidationSuite(
    ({ chainId, marketId, userAddress, ...params }: RepayParams & { isControllerApproved?: boolean }) => {
      const market = tryGetMarket(marketId)
      userMarketValidationSuite.run({ chainId, marketId, userAddress })
      validateSlippage({ slippage: params.slippage })
      repayValidationGroup(market, params, {
        requireLeverageSupported,
        validateMax,
        allowedRouteProviders,
        requireRouteProvider: 'allowedRouteProviders' in options, // If omitted skips provider validation for queries
        requireControllerApproval,
        requireIsFull,
      })
      validateZapV2(market, requireZapV2)
    },
  )
}

export const repayFormValidationSuite = (market: MarketTemplate | Nullish) =>
  createValidationSuite((params: RepayFormData) =>
    repayValidationGroup(market, params, { validateMax: true, requireLeverageSupported: false }),
  )
