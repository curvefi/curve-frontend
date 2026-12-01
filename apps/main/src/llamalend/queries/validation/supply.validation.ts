import { skipWhen, test } from 'vest'
import { getMarket, hasGauge, hasVault, tryGetMarket } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { validateIsFull } from '@/llamalend/queries/validation/borrow-fields.validation'
import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import type { MarketParams, UserMarketParams, UserMarketQuery } from '@evm-ui/queries/query-types'
import { marketIdValidationSuite } from '@evm-ui/queries/validation/market-id-validation'
import { userMarketValidationSuite } from '@evm-ui/queries/validation/user-market-validation'
import type { Decimal } from '@primitives/decimal.utils'
import { type Nullish, assert } from '@primitives/objects.utils'
import type { AllowUndefined } from '@ui/features/queries/util'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'

export type DepositMutation = { depositAmount: Decimal }

export type DepositFormValues = AllowUndefined<DepositMutation, 'depositAmount'>
export type DepositCalculatedValues = { maxDepositAmount: Decimal }
export type DepositForm = DepositFormValues & AllowUndefined<DepositCalculatedValues>

export type DepositQuery<ChainId = number> = UserMarketQuery<ChainId> & DepositMutation
export type DepositParams<ChainId = number> = FieldsOf<DepositQuery<ChainId>>

export type WithdrawMutation = { withdrawAmount: Decimal; isFull: boolean; userVaultShares: Decimal }

export type WithdrawFormValues = { withdrawAmount: Decimal | undefined }
export type WithdrawCalculatedValues = {
  maxWithdrawAmount: Decimal
  userVaultShares: Decimal
  expectedWithdrawShares: Decimal
  isFull: boolean
}
export type WithdrawForm = WithdrawFormValues & AllowUndefined<WithdrawCalculatedValues>

export type WithdrawQuery<ChainId = number> = UserMarketQuery<ChainId> & WithdrawMutation
export type WithdrawParams<ChainId = number> = FieldsOf<WithdrawQuery<ChainId>>

export type StakeMutation = { stakeShares: Decimal; isFull: boolean }

export type StakeFormValues = { stakeAssets: Decimal | undefined; isFull: boolean }
export type StakeCalculatedValues = { maxStakeAssets: Decimal; stakeShares: Decimal }
export type StakeForm = StakeFormValues & AllowUndefined<StakeCalculatedValues>

export type StakeQuery<ChainId = number> = UserMarketQuery<ChainId> & StakeMutation
export type StakeParams<ChainId = number> = FieldsOf<StakeQuery<ChainId>>
type StakeFormQuery<ChainId = number> = StakeQuery<ChainId> & { stakeAssets: Decimal }
export type StakeFormParams<ChainId = number> = FieldsOf<StakeFormQuery<ChainId>>

export type UnstakeMutation = { unstakeShares: Decimal; isFull: boolean }

export type UnstakeFormValues = { unstakeAssets: Decimal | undefined; isFull: boolean }
export type UnstakeCalculatedValues = { maxUnstakeAssets: Decimal; unstakeShares: Decimal }
export type UnstakeForm = UnstakeFormValues & AllowUndefined<UnstakeCalculatedValues>

export type UnstakeQuery<ChainId = number> = UserMarketQuery<ChainId> & UnstakeMutation
export type UnstakeParams<ChainId = number> = FieldsOf<UnstakeQuery<ChainId>>
type UnstakeFormQuery<ChainId = number> = UnstakeQuery<ChainId> & { unstakeAssets: Decimal }
export type UnstakeFormParams<ChainId = number> = FieldsOf<UnstakeFormQuery<ChainId>>

export type AssetsToSharesQuery<ChainId = number> = UserMarketQuery<ChainId> & { assets: Decimal }
export type AssetsToSharesParams<ChainId = number> = FieldsOf<AssetsToSharesQuery<ChainId>>

/**
 * Ensures the market has a vault and returns it.
 * Accepts either a market ID string or a MarketTemplate instance.
 * @throws Error if the market does not have a vault (only LendMarkets have vaults)
 */
export function requireVault(marketId: string | MarketTemplate): LendMarketTemplate {
  const market = getMarket(marketId)
  assert(hasVault(market), 'Market does not have a vault')
  return market as LendMarketTemplate
}

export function requireGauge(marketId: string): LendMarketTemplate {
  const lendMarket = requireVault(marketId)
  assert(hasGauge(lendMarket), 'Market does not have a gauge')
  return lendMarket
}

const validateHasVault = (marketId: string | Nullish) => {
  const market = tryGetMarket(marketId)
  skipWhen(!market, () => {
    test('marketId', 'Market does not have a vault', () => {
      enforce(market && hasVault(market)).isTruthy()
    })
  })
}

const validateHasGauge = (marketId: string | Nullish) => {
  const market = tryGetMarket(marketId)
  skipWhen(!market, () => {
    test('marketId', 'Market does not have a gauge', () => {
      enforce(market && hasGauge(market)).isTruthy()
    })
  })
}

const validateDepositAmount = (
  amount: Decimal | Nullish,
  { depositRequired = false }: { depositRequired?: boolean } = {},
) => {
  skipWhen(!depositRequired, () => {
    test('depositAmount', 'Deposit amount is required', () => {
      enforce(amount).isNotEmpty()
    })
  })
  skipWhen(!amount, () => {
    test('depositAmount', 'Deposit amount must be a positive number', () => {
      enforce(amount).isDecimal().gt(0)
    })
  })
}

const validateDepositMaxAmount = (amount: Decimal | Nullish, maxAmount: Decimal | Nullish) => {
  test('maxDepositAmount', 'Maximum deposit amount must be calculated', () => {
    enforce(maxAmount).isDecimal()
  })
  skipWhen(amount == null || maxAmount == null, () => {
    test('maxDepositAmount', `Amount exceeds maximum of ${maxAmount}`, () => {
      enforce(amount).lte(maxAmount!)
    })
  })
}

const validateAssetsToShares = (assets: Decimal | Nullish) => {
  test('assets', 'Assets are required', () => {
    enforce(assets).isNotEmpty()
  })
  skipWhen(!assets, () => {
    test('assets', 'Assets must be a non-negative number', () => {
      enforce(assets).isDecimal().gte(0)
    })
  })
}

// Form validation suite (for real-time form validation)
export const depositFormValidationSuite = createValidationSuite(
  ({ depositAmount = '0', maxDepositAmount }: DepositForm) => {
    validateDepositAmount(depositAmount)
    validateDepositMaxAmount(depositAmount, maxDepositAmount)
  },
)

const supplyUserValidationGroup = <IChainId extends number>(params: UserMarketParams<IChainId>) => {
  userMarketValidationSuite.run(params)
  validateHasVault(params.marketId)
}

export const marketVaultValidationSuite = createValidationSuite((params: MarketParams) => {
  marketIdValidationSuite.run(params)
  validateHasVault(params.marketId)
})

export const supplyUserValidationSuite = createValidationSuite<UserMarketParams>(params => {
  supplyUserValidationGroup(params)
})

export const depositValidationSuite = createValidationSuite((params: DepositParams) => {
  supplyUserValidationGroup(params)
  validateDepositAmount(params.depositAmount, { depositRequired: true })
})

export const claimableRewardsValidationSuite = createValidationSuite((params: UserMarketParams) => {
  supplyUserValidationGroup(params)
  validateHasGauge(params.marketId)
})

export const claimValidationSuite = createValidationSuite((params: UserMarketParams) => {
  supplyUserValidationGroup(params)
})

export const userSupplyVaultAssetsValidationSuite = createValidationSuite((params: AssetsToSharesParams) => {
  supplyUserValidationGroup(params)
  validateAssetsToShares(params.assets)
})

const validateWithdrawAmount = (
  amount: Decimal | Nullish,
  { withdrawRequired = false }: { withdrawRequired?: boolean } = {},
) => {
  skipWhen(!withdrawRequired, () => {
    test('withdrawAmount', 'Withdraw amount is required', () => {
      enforce(amount).isNotEmpty()
    })
  })
  skipWhen(!amount, () => {
    test('withdrawAmount', 'Withdraw amount must be a positive number', () => {
      enforce(amount).isDecimal().gt(0)
    })
  })
}

const validateWithdrawMaxAmount = (amount: Decimal | Nullish, maxAmount: Decimal | Nullish) => {
  test('maxWithdrawAmount', 'Maximum withdraw amount must be calculated', () => {
    enforce(maxAmount).isDecimal()
  })
  skipWhen(amount == null || maxAmount == null, () => {
    test('maxWithdrawAmount', `Amount exceeds maximum of ${maxAmount}`, () => {
      enforce(amount).lte(maxAmount!)
    })
  })
}

const validateUserVaultShares = (shares: Decimal | Nullish) =>
  test('userVaultShares', 'Vault shares must be a positive number', () => {
    enforce(shares).isDecimal().gt(0)
  })

// Form validation suite (for real-time form validation)
export const withdrawFormValidationSuite = createValidationSuite(
  ({ withdrawAmount = '0', maxWithdrawAmount, userVaultShares, expectedWithdrawShares, isFull }: WithdrawForm) => {
    validateWithdrawAmount(withdrawAmount)
    validateWithdrawMaxAmount(withdrawAmount, maxWithdrawAmount)
    test('userVaultShares', 'Vault share balance must be a non-negative number', () => {
      enforce(userVaultShares).isDecimal().gte(0)
    })
    validateIsFull(isFull)
    test('expectedWithdrawShares', 'Withdrawal share amount must be calculated', () => {
      enforce(expectedWithdrawShares).isDecimal().gt(0)
    })
    skipWhen(isFull !== false || expectedWithdrawShares == null || userVaultShares == null, () => {
      test('expectedWithdrawShares', 'Withdrawal exceeds available vault shares', () => {
        enforce(expectedWithdrawShares).lte(userVaultShares!)
      })
    })
  },
)

const withdrawValidationGroup = <IChainId extends number>({
  marketId,
  withdrawAmount = '0',
}: WithdrawParams<IChainId>) => {
  validateHasVault(marketId)
  validateWithdrawAmount(withdrawAmount, { withdrawRequired: true })
}

export const withdrawValidationSuite = createValidationSuite((params: WithdrawParams) => {
  userMarketValidationSuite.run(params)
  withdrawValidationGroup(params)
  validateIsFull(params.isFull)
  validateUserVaultShares(params.userVaultShares)
})

const validateStakeAssets = (
  assets: Decimal | Nullish,
  { stakeRequired = false }: { stakeRequired?: boolean } = {},
) => {
  skipWhen(!stakeRequired, () => {
    test('stakeAssets', 'Stake amount is required', () => {
      enforce(assets).isNotEmpty()
    })
  })
  skipWhen(!assets, () => {
    test('stakeAssets', 'Stake amount must be a positive number', () => {
      enforce(assets).isDecimal().gt(0)
    })
  })
}

const validateStakeShares = (shares: Decimal | Nullish) => {
  test('stakeShares', 'Stake shares are required', () => {
    enforce(shares).isNotEmpty()
  })
  skipWhen(!shares, () => {
    test('stakeShares', 'Stake shares must be a positive number', () => {
      enforce(shares).isDecimal().gt(0)
    })
  })
}

const validateStakeMaxAssets = (assets: Decimal | Nullish, maxAssets: Decimal | Nullish) => {
  test('maxStakeAssets', 'Maximum stake amount must be calculated', () => {
    enforce(maxAssets).isDecimal()
  })
  skipWhen(assets == null || maxAssets == null, () => {
    test('maxStakeAssets', `Amount exceeds maximum of ${maxAssets}`, () => {
      enforce(assets).lte(maxAssets!)
    })
  })
}

export const stakeFormValidationSuite = createValidationSuite(
  ({ stakeAssets = '0', stakeShares, maxStakeAssets }: StakeForm) => {
    validateStakeAssets(stakeAssets)
    validateStakeMaxAssets(stakeAssets, maxStakeAssets)
    validateStakeShares(stakeShares)
  },
)

export const stakeValidationSuite = createValidationSuite((params: UserMarketParams & StakeMutation) => {
  userMarketValidationSuite.run(params)
  validateHasVault(params.marketId)
  validateStakeShares(params.stakeShares)
})

const validateUnstakeAssets = (
  assets: Decimal | Nullish,
  { unstakeRequired = false }: { unstakeRequired?: boolean } = {},
) => {
  skipWhen(!unstakeRequired, () => {
    test('unstakeAssets', 'Unstake amount is required', () => {
      enforce(assets).isNotEmpty()
    })
  })
  skipWhen(!assets, () => {
    test('unstakeAssets', 'Unstake amount must be a positive number', () => {
      enforce(assets).isDecimal().gt(0)
    })
  })
}

const validateUnstakeShares = (shares: Decimal | Nullish) => {
  test('unstakeShares', 'Unstake shares are required', () => {
    enforce(shares).isNotEmpty()
  })
  skipWhen(!shares, () => {
    test('unstakeShares', 'Unstake shares must be a positive number', () => {
      enforce(shares).isDecimal().gt(0)
    })
  })
}

const validateUnstakeMaxAssets = (assets: Decimal | Nullish, maxAssets: Decimal | Nullish) => {
  test('maxUnstakeAssets', 'Maximum unstake amount must be calculated', () => {
    enforce(maxAssets).isDecimal()
  })
  skipWhen(assets == null || maxAssets == null, () => {
    test('maxUnstakeAssets', `Amount exceeds maximum of ${maxAssets}`, () => {
      enforce(assets).lte(maxAssets!)
    })
  })
}

export const unstakeFormValidationSuite = createValidationSuite(
  ({ unstakeAssets = '0', unstakeShares, maxUnstakeAssets }: UnstakeForm) => {
    validateUnstakeAssets(unstakeAssets)
    validateUnstakeMaxAssets(unstakeAssets, maxUnstakeAssets)
    validateUnstakeShares(unstakeShares)
  },
)

export const unstakeValidationSuite = createValidationSuite((params: UserMarketParams & UnstakeMutation) => {
  userMarketValidationSuite.run(params)
  validateHasVault(params.marketId)
  validateUnstakeShares(params.unstakeShares)
})
