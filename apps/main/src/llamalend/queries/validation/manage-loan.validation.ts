import { group } from 'vest'
import {
  validateIsFull,
  validateLeverageValuesSupported,
  validateMaxCollateral,
  validateUserCollateral,
} from '@/llamalend/queries/validation/borrow-fields.validation'
import type {
  CloseLoanParams,
  CollateralCalculatedValues,
  CollateralFormValues,
  CollateralHealthParams,
  CollateralParams,
} from '@/llamalend/queries/validation/manage-loan.types'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import { chainValidationGroup } from '@evm-ui/queries/validation/chain-validation'
import { llamaApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { marketIdValidationGroup, marketIdValidationSuite } from '@evm-ui/queries/validation/market-id-validation'
import type { AllowUndefined } from '@ui/features/queries/util'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'

export type CollateralForm = CollateralFormValues & AllowUndefined<CollateralCalculatedValues>

const collateralValidationGroup = ({
  chainId,
  userCollateral,
  maxCollateral,
  marketId,
  userAddress,
}: CollateralParams) =>
  group('chainValidation', () => {
    marketIdValidationSuite.run({ chainId, marketId })
    evmAddressValidationGroup({ evmAddress: userAddress })
    validateUserCollateral(userCollateral, { required: true })
    validateMaxCollateral(userCollateral, maxCollateral, { required: true })
  })

export const collateralValidationSuite = createValidationSuite((params: CollateralParams) =>
  collateralValidationGroup(params),
)

export const leverageCollateralValidationSuite = createValidationSuite((params: CollateralParams) => {
  collateralValidationGroup(params)
  validateLeverageValuesSupported(params.marketId)
})

export const leverageUserMarketValidationSuite = createValidationSuite(
  ({ chainId, marketId, userAddress }: UserMarketParams) => {
    chainValidationGroup({ chainId })
    llamaApiValidationGroup({ chainId })
    marketIdValidationGroup({ marketId })
    evmAddressValidationGroup({ evmAddress: userAddress })
    validateLeverageValuesSupported(marketId)
  },
)

export const addCollateralFormValidationSuite = createValidationSuite((params: CollateralForm) => {
  validateUserCollateral(params.userCollateral, { required: true })
  validateMaxCollateral(params.userCollateral, params.maxCollateral, { required: true })
})

export const removeCollateralFormValidationSuite = createValidationSuite((params: CollateralForm) => {
  validateUserCollateral(params.userCollateral, { required: true })
  validateMaxCollateral(params.userCollateral, params.maxCollateral, { required: true })
})
export const collateralHealthValidationSuite = createValidationSuite(({ isFull, ...rest }: CollateralHealthParams) => {
  collateralValidationGroup(rest)
  validateIsFull(isFull)
})

export const closeLoanValidationSuite = createValidationSuite(
  ({ chainId, marketId, userAddress, slippage }: CloseLoanParams) => {
    chainValidationGroup({ chainId })
    llamaApiValidationGroup({ chainId })
    marketIdValidationGroup({ marketId })
    evmAddressValidationGroup({ evmAddress: userAddress })
    validateSlippage({ slippage })
  },
)
