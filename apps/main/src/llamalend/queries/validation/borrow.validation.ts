import { group, skipWhen, test } from 'vest'
import { isRouteProviderRequired, tryGetMarket } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import {
  validateDebt,
  validateControllerApproval,
  validateLeverageEnabled,
  validateMaxCollateral,
  validateMaxDebt,
  validateRange,
  validateRoute,
  validateRouteCalldata,
  validateRouteProvider,
  validateUserBorrowed,
  validateUserCollateral,
} from '@/llamalend/queries/validation/borrow-fields.validation'
import { marketIdValidationSuite } from '@evm-ui/queries/validation/market-id-validation'
import type { Nullish } from '@primitives/objects.utils'
import type { RouteProvider } from '@primitives/router.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'
import { type FieldsOf } from '@ui/lib/validation/types'
import { type CreateLoanDebtParams, type CreateLoanForm } from '../../features/borrow/types'
import { getCreateLoanImplementation } from '../create-loan/create-loan-query.helpers'

const createLoanFormValidationGroup = (
  {
    userBorrowed,
    userCollateral,
    debt,
    range,
    maxDebt,
    maxCollateral,
    leverageEnabled,
    routeId,
    isControllerApproved,
  }: FieldsOf<CreateLoanForm & { isControllerApproved: boolean }>,
  {
    requireDebt,
    requireMaxDebt,
    requireLeverageEnabled,
    requireCollateral,
    ignoreMaxCollateral,
    market,
    requireControllerApproval,
  }: {
    requireDebt: boolean
    requireMaxDebt: boolean
    requireLeverageEnabled: boolean
    requireCollateral: boolean
    ignoreMaxCollateral: boolean
    market: MarketTemplate | Nullish
    requireControllerApproval: boolean
  },
) =>
  group('createLoanFormValidationGroup', () => {
    validateUserBorrowed(userBorrowed)
    validateUserCollateral(userCollateral, { required: requireCollateral })
    validateDebt(debt, { required: requireDebt })
    validateRange(range)
    validateMaxDebt(debt, maxDebt, { required: requireMaxDebt })
    if (!ignoreMaxCollateral) validateMaxCollateral(userCollateral, maxCollateral, { required: requireCollateral })
    validateLeverageEnabled(leverageEnabled, { required: requireLeverageEnabled })
    validateRouteCalldata(routeId, market)
    validateControllerApproval(isControllerApproved, { required: requireControllerApproval })
  })

function validateCreateLoanFieldsForMarket(
  params: FieldsOf<CreateLoanForm & { marketId: string }>,
  {
    requireDebt,
    allowedRouteProviders,
    requireRouteProvider,
  }: {
    requireDebt: boolean
    allowedRouteProviders: readonly RouteProvider[] | undefined
    requireRouteProvider: boolean
  },
) {
  const { marketId, leverageEnabled, routeId, userBorrowed } = params
  const market = tryGetMarket(marketId)
  skipWhen(!market, () => {
    const [type] = market ? getCreateLoanImplementation(market, !!leverageEnabled) : []
    // if we don't need debt we cannot need a route, as we need a route to calculate max debt
    validateRoute(routeId, !!(type && requireDebt && leverageEnabled && isRouteProviderRequired(type)))
    if (requireRouteProvider) validateRouteProvider(routeId, allowedRouteProviders, type === 'zapV2')
    skipWhen(type == null, () => {
      test('userBorrowed', `Borrow amount is not supported for creating loan ${type}`, () => {
        enforce(+(userBorrowed ?? '0')).equals(0)
      })
    })
  })
}

export const createLoanFormValidationSuite = (marketId: string | undefined) =>
  createValidationSuite((params: CreateLoanForm) => {
    createLoanFormValidationGroup(params, {
      requireDebt: true,
      requireMaxDebt: true,
      requireLeverageEnabled: false,
      requireCollateral: true,
      ignoreMaxCollateral: false,
      market: tryGetMarket(marketId) ?? undefined,
      requireControllerApproval: false,
    })
    validateCreateLoanFieldsForMarket(
      { ...params, marketId },
      { requireDebt: true, allowedRouteProviders: undefined, requireRouteProvider: false },
    )
  })

export const createLoanQueryValidationSuite = (options: {
  requireDebt: boolean
  ignoreMaxCollateral?: boolean
  requireCollateral?: boolean
  requireMaxDebt?: boolean
  requireLeverageEnabled?: boolean
  allowedRouteProviders?: readonly RouteProvider[]
  requireControllerApproval?: boolean
}) => {
  const {
    requireDebt,
    requireMaxDebt = requireDebt,
    requireCollateral = false,
    ignoreMaxCollateral = !requireCollateral,
    requireLeverageEnabled = false,
    allowedRouteProviders,
    requireControllerApproval = false,
  } = options
  return createValidationSuite((params: CreateLoanDebtParams & { isControllerApproved?: boolean }) => {
    marketIdValidationSuite.run(params)
    validateSlippage({ slippage: params.slippage })
    createLoanFormValidationGroup(params, {
      requireDebt,
      requireMaxDebt,
      requireLeverageEnabled,
      requireCollateral,
      ignoreMaxCollateral,
      market: tryGetMarket(params.marketId) ?? undefined,
      requireControllerApproval,
    })
    validateCreateLoanFieldsForMarket(params, {
      requireDebt,
      allowedRouteProviders,
      requireRouteProvider: 'allowedRouteProviders' in options, // If omitted skips provider validation for queries
    })
  })
}
