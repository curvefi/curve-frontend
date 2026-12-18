import { each, skipWhen, test } from 'vest'
import { STELLAR_POOL_LIMITS as limits } from '@/stellar/features/create-pool/constants'
import type { PoolQuery } from '@/stellar/queries/query-types'
import { validatePool } from '@/stellar/queries/validation/pool.validation'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe, notFalsy, notFalsyArray, type Nullish } from '@primitives/objects.utils'
import { poolAmountField, poolMaxAmountField } from '@ui/features/pool-forms/pool-form.utils'
import type { DeepPartial } from '@ui/features/queries/util'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'

export type QuoteQuery = PoolQuery & { amounts: (Decimal | undefined)[]; decimals: number[] }
export type QuoteParams = FieldsOf<DeepPartial<QuoteQuery>>
export type ExpectedLpQuery = QuoteQuery & {
  isDeposit: boolean
  isSeed?: boolean
  supply?: Decimal
  isBalanced?: boolean
  maxAmounts?: (Decimal | undefined)[]
  lpAmount?: Decimal
  maxLpAmount?: Decimal
  isExactBurn?: boolean
}
export type ExpectedLpParams = FieldsOf<DeepPartial<ExpectedLpQuery>>

export const validateAmount = (field: string, amount: Decimal | Nullish, required = false) => {
  test(field, 'Enter a valid non-negative amount', () => {
    enforce(required ? amount : amount || '0')
      .isDecimal({ decimal_digits: '0,' })
      .gte(0)
  })
}

export const validateLpAmount = (lpAmount: Decimal | Nullish) => {
  validateAmount('lpAmount', lpAmount)
  test('lpAmount', 'Enter an LP amount', () => {
    enforce(lpAmount).isDecimal().gt(0)
  })
}

export const validateLiquidityInputs = ({
  amounts,
  decimals,
  supply,
  isSeed,
  isDeposit,
}: Pick<ExpectedLpParams, 'amounts' | 'decimals' | 'supply' | 'isSeed' | 'isDeposit'>) => {
  skipWhen(!isDeposit, () => {
    test('isSeed', 'Pool seed status is unavailable', () => {
      enforce(isSeed).isBoolean()
    })
  })
  skipWhen(!!isDeposit, () => {
    test('supply', 'Pool supply is unavailable', () => {
      enforce(supply).isDecimal().gt(0)
    })
  })
  test('root', 'Pool data is unavailable', () => {
    enforce(decimals?.length).isNumber().gte(limits.tokens.min).lte(limits.tokens.max).equals(amounts?.length)
    decimals?.forEach(precision => enforce(precision).isNumber())
  })
  each(notFalsyArray(amounts), (amount, index) => validateAmount(poolAmountField(index), amount))
  test('root', isDeposit ? 'Enter an amount to deposit' : 'Enter an amount to withdraw', () => {
    enforce(maybe(amounts, amounts => notFalsy(...amounts).filter(amount => +amount > 0).length)).gt(0)
  })
  skipWhen(!isDeposit || isSeed !== true, () => {
    test('root', 'Seed deposits require a positive amount of every coin', () => {
      decimals?.forEach((_, index) => {
        enforce(maybe(amounts?.[index], amount => +amount)).gt(0)
      })
    })
  })
}

export const validateMaxAmounts = (
  { amounts, maxAmounts }: Pick<ExpectedLpParams, 'amounts' | 'maxAmounts'>,
  field: typeof poolAmountField | typeof poolMaxAmountField = poolAmountField,
) => {
  each(notFalsyArray(amounts), (amount, index) => {
    test(poolMaxAmountField(index), 'Maximum withdrawal is unavailable', () => {
      enforce(maxAmounts?.[index]).isDecimal().gte(0)
    })
    test(field(index), 'Amount exceeds the maximum withdrawal', () => {
      enforce(+(amount || '0')).lte(maybe(maxAmounts?.[index], amount => +amount)!)
    })
  })
}

export const quoteValidationSuite = createValidationSuite(
  ({
    pool,
    network,
    isDeposit,
    isBalanced,
    amounts,
    decimals,
    supply,
    isSeed,
    maxAmounts,
    lpAmount,
  }: ExpectedLpQuery) => {
    validatePool({ pool, network })
    validateLiquidityInputs({ amounts, decimals, supply, isSeed, isDeposit })
    skipWhen(isDeposit || !!isBalanced, () => validateMaxAmounts({ amounts, maxAmounts }))
    skipWhen(isDeposit || !isBalanced, () => validateLpAmount(lpAmount))
  },
)
