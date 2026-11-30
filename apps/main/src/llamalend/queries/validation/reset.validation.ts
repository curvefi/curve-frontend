import { skipWhen, test } from 'vest'
import { hasResetPosition, tryGetMarket } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { getResetDebtReduction } from '@/llamalend/queries/reset/reset-query.helpers'
import { validateMaxBorrowed } from '@/llamalend/queries/validation/borrow-fields.validation'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketParams, UserMarketQuery } from '@evm-ui/queries/query-types'
import { userMarketValidationSuite } from '@evm-ui/queries/validation/user-market-validation'
import type { Decimal } from '@primitives/decimal.utils'
import { type Nullish, maybe } from '@primitives/objects.utils'
import type { AllowUndefined } from '@ui/features/queries/util'
import { decimalGreaterThan } from '@ui/lib/decimal'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'

type ResetInputs = {
  /** The amount of borrow tokens already converted from collateral in the user's band */
  convertedBorrowed: Decimal
  /** The amount of borrow tokens entered by the user to pay from their wallet; this goes into the `repay` function's debt argument */
  userBorrowed: Decimal
}

export type ResetCalculatedValues = {
  /** The amount of borrow tokens already converted from collateral in the user's band */
  convertedBorrowed?: Decimal
  /** User's wallet balance of the borrow token; caps `userBorrowed` */
  maxBorrowed?: Decimal
  /** Current outstanding debt capping convertedBorrowed + userBorrowed (we route users to the close tab for full repayments) */
  maxTotalBorrowed?: Decimal
  /** Minimum wallet amount (userBorrowed) required to reset; returned by `tokensToShrink` */
  minBorrowed?: Decimal
  /** Whether the user's position can be reset with repay shrink */
  resetAvailable?: boolean
}

export type ResetFormValues = AllowUndefined<Pick<ResetInputs, 'userBorrowed'>>
export type ResetForm = ResetFormValues & ResetCalculatedValues

export type ResetQuery<ChainId = IChainId> = UserMarketQuery<ChainId> & ResetInputs & ResetCalculatedValues
export type ResetParams<ChainId = IChainId> = FieldsOf<ResetQuery<ChainId>>

const validateResetSupported = (marketId: MarketTemplate | string | Nullish) => {
  const market = maybe(marketId, id => tryGetMarket(id))
  skipWhen(!market, () => {
    test('marketId', 'Reset is only available for Llamalend v2 lend markets', () => {
      enforce(hasResetPosition(market)).isTruthy()
    })
  })
}

const validateAmount = ({
  field,
  label,
  value,
}: {
  field: keyof ResetInputs
  label: string
  value: Decimal | Nullish
}) => {
  skipWhen(value == null, () => {
    test(field, `${label} must be a non-negative number`, () => {
      enforce(value).isDecimal().gte(0)
    })
  })
}

const validateMaxUserBorrowed = (userBorrowed: Decimal | Nullish, maxBorrowed: Decimal | Nullish) => {
  skipWhen(!userBorrowed, () => {
    test('maxBorrowed', 'Wallet balance must be loaded before it can be validated', () => {
      enforce(maxBorrowed).isDecimal()
    })
  })
  validateMaxBorrowed(userBorrowed, { label: `reset amount`, maxBorrowed, required: false })
}

const validateMinimumResetAmount = (userBorrowed: Decimal | Nullish, minBorrowed: Decimal | Nullish) => {
  test('minBorrowed', 'Minimum reset amount must be loaded before it can be validated', () => {
    enforce(minBorrowed).isDecimal()
  })
  skipWhen(minBorrowed == null, () => {
    test('userBorrowed', `Add at least ${minBorrowed} from wallet to reset this position`, () => {
      enforce(userBorrowed ?? '0').gte(minBorrowed!)
    })
  })
}

const validateMaxDebtReduction = (
  convertedBorrowed: Decimal | Nullish,
  userBorrowed: Decimal | Nullish,
  maxTotalBorrowed: Decimal | Nullish,
) => {
  const debtReduction = getResetDebtReduction({ convertedBorrowed, userBorrowed })

  test('maxTotalBorrowed', 'Total borrowed amount must be loaded before it can be validated', () => {
    enforce(maxTotalBorrowed).isDecimal()
  })
  skipWhen(maxTotalBorrowed == null, () => {
    test('userBorrowed', 'Use the close tab to fully repay and close this position', () => {
      enforce(decimalGreaterThan(maxTotalBorrowed!, debtReduction)).isTruthy()
    })
  })
}

const validateResetAvailable = (resetAvailable: boolean | Nullish, { requireLoaded }: { requireLoaded: boolean }) => {
  if (requireLoaded) {
    test('root', 'Reset availability must be loaded before it can be validated', () => {
      enforce(resetAvailable != null).isTruthy()
    })
  }
  skipWhen(resetAvailable == null, () => {
    test('root', 'Reset is only available for soft-liquidation positions with enough non-converted bands', () => {
      enforce(resetAvailable).isTruthy()
    })
  })
}

const resetValidationGroup = (
  { convertedBorrowed, userBorrowed, maxBorrowed, maxTotalBorrowed, minBorrowed, resetAvailable }: FieldsOf<ResetForm>,
  { requireLoadedAvailability }: { requireLoadedAvailability: boolean },
) => {
  validateResetAvailable(resetAvailable, { requireLoaded: requireLoadedAvailability })
  skipWhen(!resetAvailable, () => {
    validateAmount({ field: 'convertedBorrowed', label: 'Converted collateral', value: convertedBorrowed })
    validateAmount({ field: 'userBorrowed', label: 'Wallet amount', value: userBorrowed })
    validateMaxUserBorrowed(userBorrowed, maxBorrowed)
    validateMinimumResetAmount(userBorrowed, minBorrowed)
    validateMaxDebtReduction(convertedBorrowed, userBorrowed, maxTotalBorrowed)
  })
}

export const resetSupportedValidationSuite = createValidationSuite(
  ({ chainId, marketId, userAddress }: UserMarketParams<IChainId>) => {
    userMarketValidationSuite.run({ chainId, marketId, userAddress })
    validateResetSupported(marketId)
  },
)

export const resetValidationSuite = createValidationSuite(
  ({ chainId, marketId, userAddress, ...params }: ResetParams) => {
    userMarketValidationSuite.run({ chainId, marketId, userAddress })
    validateResetSupported(marketId)
    resetValidationGroup(params, { requireLoadedAvailability: true })
  },
)

export const resetFormValidationSuite = (market: MarketTemplate | Nullish) =>
  createValidationSuite((params: ResetForm) => {
    validateResetSupported(market)
    resetValidationGroup(params, { requireLoadedAvailability: false })
  })
