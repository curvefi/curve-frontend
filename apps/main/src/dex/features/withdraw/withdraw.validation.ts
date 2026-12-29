import { each, omitWhen, skipWhen, test } from 'vest'
import { tryGetPool } from '@/dex/pool.utils'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { poolValidationGroup } from '@evm-ui/queries/validation/pool-validation'
import { userPoolValidationSuite } from '@evm-ui/queries/validation/user-pool-validation'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe, range, type Nullish } from '@primitives/objects.utils'
import {
  LP_TOKEN_DECIMALS,
  poolAmountField,
  poolMaxAmountField,
  type PoolAmountField,
} from '@ui/features/pool-forms/pool-form.utils'
import {
  type AdvancedWithdrawFormValues,
  getAdvancedWithdrawParams,
  getOneCoinWithdrawParams,
  type OneCoinWithdrawFormValues,
} from '@ui/features/pool-forms/withdraw/withdraw-form.utils'
import { validateOneCoinWithdrawQuote } from '@ui/features/pool-forms/withdraw/withdraw.validation'
import { decimalEqual } from '@ui/lib/decimal'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'
import type {
  UserWithdrawParams,
  WithdrawLpParams,
  WithdrawMaxParams,
  WithdrawOneCoinParams,
  WithdrawParams,
} from './types'
import { getMaximumWithdrawBurn } from './withdraw.utils'

type AmountField = (index: number) => PoolAmountField | 'quotedAmount'

const validateLpAmount = (
  lpAmount: WithdrawLpParams['lpAmount'],
  /** We allow zero when validating a user's LP balance, but withdrawing 0 LPs is not allowed **/
  { allowZero = false },
) =>
  test('lpAmount', 'Enter a valid LP amount', () => {
    enforce(lpAmount)
      .isDecimal({ decimal_digits: `0,${LP_TOKEN_DECIMALS}` })
      [allowZero ? 'gte' : 'gt'](0)
  })

const validateHasAmount = ({ amounts }: WithdrawParams) =>
  test('root', 'Enter an amount to withdraw', () => {
    enforce(amounts)
      .isArray()
      .condition(() => amounts!.some(amount => amount && +amount))
  })

export const unstakeValidationSuite = createValidationSuite(
  (params: UserPoolParams & Pick<WithdrawLpParams, 'lpAmount'>) => {
    userPoolValidationSuite.run(params)
    curveApiValidationGroup(params, { requireRpc: true })
    validateLpAmount(params.lpAmount, { allowZero: false })
  },
)

const validateAmountPrecision = (field: string, amount: Decimal | Nullish, decimals: number | Nullish) =>
  skipWhen(amount == null || decimals == null, () => {
    test(field, 'Amount exceeds token decimal precision', () => {
      enforce(amount).isDecimal({ decimal_digits: `0,${decimals}` })
    })
  })

const validateMaxAmount = (field: string, amount: Decimal | Nullish, maximum: Decimal | Nullish) =>
  skipWhen(amount == null || maximum == null, () => {
    test(field, 'Amount exceeds the maximum withdrawal', () => {
      enforce(amount).lte(maximum!)
    })
  })

const validateAmounts = ({ amounts, decimals }: WithdrawParams, field: AmountField = poolAmountField) => {
  test('decimals', 'Decimals are required', () => {
    enforce(decimals).isArray().isNotEmpty()
  })
  each(decimals ?? [], (decimal, index) =>
    test(field(index), 'Token decimals must be a non-negative number', () => {
      enforce(decimal).isNumber().gte(0)
    }),
  )
  test('root', 'Amounts must match pool token count', () => {
    enforce(amounts?.length).equals(decimals?.length)
  })
  each(amounts ?? [], (amount, index) => {
    test(field(index), 'Enter a valid non-negative amount', () => {
      enforce(amount).isDecimal({ decimal_digits: '0,' }).gte(0)
    })
    validateAmountPrecision(field(index), amount, decimals?.[index])
  })
}

const validateWithdraw = ({ amounts, slippage, ...params }: WithdrawParams, field: AmountField = poolAmountField) => {
  validateSlippage({ slippage })
  test('mode', 'Invalid withdrawal mode', () => {
    enforce(params.mode).inside(['balanced', 'unbalanced', 'one-coin'])
  })
  omitWhen(params.mode !== 'balanced' && params.mode !== 'one-coin', () => {
    if (params.mode !== 'balanced' && params.mode !== 'one-coin') return // type safety inside skipWhen
    validateLpAmount(params.lpAmount, { allowZero: false })
  })
  skipWhen(params.mode !== 'one-coin', () => {
    if (params.mode !== 'one-coin') return // type safety inside skipWhen
    test('tokenIndex', 'Invalid pool token index', () => {
      enforce(params.tokenIndex)
        .isNumber()
        .inside(range(amounts?.length ?? 0))
    })
    each(amounts ?? [], (amount, index) => {
      omitWhen(index !== params.tokenIndex, () =>
        test(field(index), 'Enter an amount to withdraw', () => {
          enforce(amount).gt(0)
        }),
      )
      omitWhen(index === params.tokenIndex, () =>
        test(field(index), 'Only the selected token can have a withdrawal amount', () => {
          enforce(amount).condition(() => decimalEqual(amount!, '0'))
        }),
      )
    })
  })
}

const validateWithdrawBalance = ({ maxLpAmount, ...params }: WithdrawParams) => {
  test('maxLpAmount', 'LP balance is unavailable', () => {
    enforce(maxLpAmount).isDecimal().gte(0)
  })
  omitWhen(params.mode !== 'balanced' && params.mode !== 'one-coin', () => {
    if (params.mode !== 'balanced' && params.mode !== 'one-coin') return
    const field = ({ balanced: 'maxLpAmount', 'one-coin': 'lpAmount' } as const)[params.mode]
    omitWhen(params.lpAmount == null || maxLpAmount == null, () =>
      test(field, 'Insufficient LP balance', () => {
        enforce(params.lpAmount).lte(maxLpAmount!)
      }),
    )
  })
}

type FormParams = WithdrawParams & { expectedLp?: Decimal; maxAmounts: (Decimal | undefined)[] | undefined }

const validateForm = (params: FormParams, field: AmountField = poolAmountField) => {
  const { expectedLp, maxLpAmount, mode, amounts, maxAmounts } = params
  const maximumBurn = maybe(expectedLp, expectedLp => getMaximumWithdrawBurn(expectedLp, params))
  validateAmounts(params, field)
  validateWithdraw(params, field)
  validateWithdrawBalance(params)
  test('expectedLp', 'Withdrawal quote is unavailable', () => {
    enforce(expectedLp)
      .isDecimal({ decimal_digits: `0,${LP_TOKEN_DECIMALS}` })
      .gt(0)
  })
  omitWhen(maximumBurn == null || maxLpAmount == null, () => {
    const fieldName = ({ 'one-coin': 'expectedLp', balanced: 'maxLpAmount', unbalanced: 'maxLpAmount' } as const)[mode!]
    test(
      fieldName,
      'Maximum LP required exceeds the available LP balance. Reduce the token amounts.',
      () => {
        enforce(maximumBurn).lte(maxLpAmount!)
      },
      fieldName,
    )
  })
  omitWhen(params.mode !== 'balanced' && params.mode !== 'one-coin', () => {
    if (params.mode !== 'balanced' && params.mode !== 'one-coin') return // type safety inside skipWhen
    test('expectedLp', 'LP burn does not match the selected LP amount', () => {
      enforce(maximumBurn).condition(() => decimalEqual(maximumBurn!, params.lpAmount!))
    })
  })
  each(amounts ?? [], (amount, index) => {
    omitWhen(mode !== 'unbalanced' || !Number(amount), () => {
      const maxField = poolMaxAmountField(index)
      const maximum = maxAmounts?.[index]
      test(maxField, 'Pool reserve is unavailable', () => {
        enforce(maximum).isDecimal().gte(0)
      })
      validateMaxAmount(maxField, amount, maximum)
    })
  })
}

export const advancedWithdrawFormValidationSuite = createValidationSuite((values: AdvancedWithdrawFormValues) => {
  const params = getAdvancedWithdrawParams(values)
  validateHasAmount(params)
  validateForm(params)
})

export const oneCoinWithdrawFormValidationSuite = createValidationSuite((values: OneCoinWithdrawFormValues) => {
  const { amount, tokenIndex, decimals, poolReserve } = values
  validateForm(getOneCoinWithdrawParams(values), () => 'quotedAmount')
  test('amount', 'Enter an amount to withdraw', () => {
    enforce(amount).isDecimal({ decimal_digits: '0,' }).gt(0)
  })
  validateAmountPrecision('decimals', amount, decimals?.[tokenIndex])
  validateMaxAmount('poolReserve', amount, poolReserve)
})

export const withdrawQueryValidationSuite = createValidationSuite((params: WithdrawParams) => {
  poolValidationGroup(params)
  curveApiValidationGroup(params, { requireRpc: true })
  validateHasAmount(params)
  validateAmounts(params)
  validateWithdraw(params)
  test('isWrapped', () => {
    enforce(params.isWrapped).isBoolean()
  })
})

export const userWithdrawParamsValidationSuite = createValidationSuite(
  ({ userAddress, ...params }: UserWithdrawParams) => {
    withdrawQueryValidationSuite.run(params)
    validateWithdrawBalance(params)
    evmAddressValidationGroup({ evmAddress: userAddress })
  },
)

const validateLpQuery = ({ chainId, poolAddress, lpAmount, isWrapped }: WithdrawLpParams) => {
  poolValidationGroup({ chainId, poolAddress })
  curveApiValidationGroup({ chainId }, { requireRpc: true })
  validateLpAmount(lpAmount, { allowZero: true })
  test('isWrapped', () => {
    enforce(isWrapped).isBoolean()
  })
}

export const withdrawMaxValidationSuite = createValidationSuite(({ index, ...params }: WithdrawMaxParams) => {
  validateLpQuery(params)
  test('index', 'Invalid pool token index', () => {
    const pool = tryGetPool(params.poolAddress)
    const tokens = params.isWrapped ? pool?.wrappedCoins : pool?.underlyingCoins
    enforce(index)
      .isNumber()
      .inside(range(tokens?.length ?? 0))
  })
})

export const withdrawOneCoinQuoteValidationSuite = createValidationSuite((params: WithdrawOneCoinParams) => {
  withdrawMaxValidationSuite.run({ ...params, lpAmount: params.supply })
  validateOneCoinWithdrawQuote(params)
  test('isWrapped', 'Wrapped one-coin withdrawal is unavailable', () => {
    const pool = tryGetPool(params.poolAddress)
    enforce(!params.isWrapped || !pool || !(pool.isLending && pool.zap)).isTruthy()
  })
})
