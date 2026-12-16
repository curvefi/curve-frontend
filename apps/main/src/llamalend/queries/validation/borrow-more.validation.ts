import { skipWhen, test } from 'vest'
import { isRouteProviderRequired, tryGetMarket } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { getBorrowMoreImplementation } from '@/llamalend/queries/borrow-more/borrow-more-query.helpers'
import {
  validateControllerApproval,
  validateDebt,
  validateLeverageEnabled,
  validateLeverageSupported,
  validateMaxBorrowed,
  validateMaxCollateral,
  validateMaxDebt,
  validateRoute,
  validateRouteCalldata,
  validateRouteProvider,
  validateUserBorrowed,
  validateUserCollateral,
} from '@/llamalend/queries/validation/borrow-fields.validation'
import type { UserMarketQuery } from '@evm-ui/queries/query-types'
import { llamaApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { marketIdValidationGroup } from '@evm-ui/queries/validation/market-id-validation'
import type { Decimal } from '@primitives/decimal.utils'
import type { Nullish } from '@primitives/objects.utils'
import type { RouteProvider } from '@primitives/router.utils'
import type { AllowUndefined } from '@ui/features/queries/util'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'
import { FieldsOf } from '@ui/lib/validation/types'

export type BorrowMoreMutation = {
  userCollateral: Decimal
  userBorrowed: Decimal
  debt: Decimal
  slippage: Decimal
  leverageEnabled: boolean | undefined // undefined until we know if the position is leveraged
  routeId: string | undefined
}

export type BorrowMoreCalculatedValues = { maxDebt: Decimal; maxCollateral: Decimal; maxBorrowed: Decimal }

export type BorrowMoreFormValues = AllowUndefined<BorrowMoreMutation, 'userCollateral' | 'userBorrowed' | 'debt'>
export type BorrowMoreForm = BorrowMoreFormValues & AllowUndefined<BorrowMoreCalculatedValues>

export type BorrowMoreQuery<ChainId = number> = UserMarketQuery<ChainId> &
  BorrowMoreMutation &
  Pick<BorrowMoreCalculatedValues, 'maxDebt'>
export type BorrowMoreParams<ChainId = number> = FieldsOf<BorrowMoreQuery<ChainId>>

const validateBorrowMoreFieldsForMarket = ({
  marketId,
  leverageEnabled,
  routeId,
  debt,
  userBorrowed,
}: {
  marketId: string | Nullish
  leverageEnabled: boolean | Nullish
  routeId: string | Nullish
  debt: Decimal | Nullish
  userBorrowed: Decimal | Nullish
}) => {
  const market = tryGetMarket(marketId)
  skipWhen(!market, () => {
    const [type] = market ? getBorrowMoreImplementation(market, leverageEnabled) : []
    validateRoute(routeId, !!(debt && leverageEnabled && type && isRouteProviderRequired(type)))
    skipWhen(type == null, () => {
      test('userBorrowed', `Borrow amount is not supported for borrow more ${type}`, () => {
        enforce(+(userBorrowed ?? '0')).equals(0)
      })
    })
  })
}

// Form validation suite (for real-time form validation)
export const borrowMoreFormValidationSuite = (market: MarketTemplate | Nullish) =>
  createValidationSuite(
    ({
      userCollateral = '0',
      userBorrowed = '0',
      debt,
      maxBorrowed,
      maxCollateral,
      maxDebt,
      slippage,
      leverageEnabled,
      routeId,
    }: BorrowMoreForm) => {
      validateUserCollateral(userCollateral, { required: false })
      validateMaxCollateral(userCollateral, maxCollateral, { required: false })
      validateUserBorrowed(userBorrowed)
      validateMaxBorrowed(userBorrowed, { label: `debt amount`, maxBorrowed, required: true })
      validateDebt(debt, { required: true })
      validateMaxDebt(debt, maxDebt, { required: true })
      validateSlippage({ slippage })
      validateLeverageEnabled(leverageEnabled, { required: false })
      validateRouteCalldata(routeId, market)
    },
  )

// Query validation suite (for API queries)
export const borrowMoreValidationGroup = <IChainId extends number>(
  {
    chainId,
    marketId,
    userCollateral = '0',
    userBorrowed = '0',
    debt,
    maxDebt,
    userAddress,
    slippage,
    leverageEnabled,
    routeId,
    isControllerApproved,
  }: BorrowMoreParams<IChainId> & { isControllerApproved?: boolean },
  {
    requireLeverageEnabled = false,
    requireLeverageSupported = requireLeverageEnabled,
    requireDebt = false,
    requireMaxDebt = requireDebt,
    ignoreMaxDebt = !requireMaxDebt,
    requireControllerApproval = false,
  }: {
    requireLeverageEnabled?: boolean
    requireLeverageSupported?: boolean
    requireDebt?: boolean
    requireMaxDebt?: boolean
    ignoreMaxDebt?: boolean
    requireControllerApproval?: boolean
  } = {},
) => {
  chainValidationGroup({ chainId })
  llamaApiValidationGroup({ chainId })
  marketIdValidationGroup({ marketId })
  evmAddressValidationGroup({ evmAddress: userAddress })
  validateUserCollateral(userCollateral, { required: false })
  validateUserBorrowed(userBorrowed)
  validateDebt(debt, { required: requireDebt })
  if (!ignoreMaxDebt) validateMaxDebt(debt, maxDebt, { required: requireMaxDebt })
  validateBorrowMoreFieldsForMarket({ marketId, leverageEnabled, routeId, debt, userBorrowed })
  validateRouteCalldata(routeId, tryGetMarket(marketId))
  validateSlippage({ slippage })
  validateLeverageEnabled(leverageEnabled, { required: requireLeverageEnabled })
  validateLeverageSupported(marketId, { required: requireLeverageSupported })
  validateControllerApproval(isControllerApproved, { required: requireControllerApproval })
}

export const borrowMoreValidationSuite = ({
  requireLeverageEnabled,
  requireDebt = false,
  requireMaxDebt = requireDebt,
  requireControllerApproval = false,
}: {
  requireLeverageEnabled: boolean
  requireDebt?: boolean
  requireMaxDebt?: boolean
  requireControllerApproval?: boolean
}) =>
  createValidationSuite((params: BorrowMoreParams & { isControllerApproved?: boolean }) =>
    borrowMoreValidationGroup(params, {
      requireLeverageEnabled,
      requireDebt,
      requireMaxDebt,
      requireControllerApproval,
    }),
  )

export const borrowMoreMutationValidationSuite = (allowedRouteProviders: readonly RouteProvider[] | undefined) =>
  createValidationSuite((params: BorrowMoreParams) => {
    borrowMoreValidationGroup(params, { requireDebt: true, requireMaxDebt: true })
    validateDebt(params.debt)
    const market = tryGetMarket(params.marketId)
    const [type] = market ? getBorrowMoreImplementation(market, params.leverageEnabled) : []
    validateRouteProvider(params.routeId, allowedRouteProviders, type === 'zapV2')
  })

export const leveragedBorrowMoreValidationSuite = createValidationSuite((params: BorrowMoreParams) =>
  borrowMoreValidationGroup(params, { requireLeverageEnabled: true, requireDebt: true, requireMaxDebt: false }),
)
