import { BigNumber } from 'bignumber.js'
import { omitWhen, skipWhen, test } from 'vest'
import type {
  WithdrawOneCoinParams,
  WithdrawSimulationParams,
  WithdrawSimulationQuery,
} from '@/stellar/features/withdraw/types'
import { calculateMaximumBurn } from '@/stellar/lib/amounts'
import { isComplete } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes, type Nullish } from '@primitives/objects.utils'
import { LP_TOKEN_DECIMALS, poolMaxAmountField } from '@ui/features/pool-forms/pool-form.utils'
import {
  getAdvancedWithdrawParams,
  getOneCoinWithdrawParams,
  type AdvancedWithdrawFormValues,
  type OneCoinWithdrawFormValues,
} from '@ui/features/pool-forms/withdraw/withdraw-form.utils'
import { validateOneCoinWithdrawQuote } from '@ui/features/pool-forms/withdraw/withdraw.validation'
import { decimalEqual, decimalMinus, decimalRound } from '@ui/lib/decimal'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'
import { validateAmount, validateLiquidityInputs, validateLpAmount, validateMaxAmounts } from './liquidity.validation'
import { validateAccount, validatePool } from './pool.validation'

const validateOutputs = ({
  amounts,
  decimals,
  supply,
  maxAmounts,
  mode,
}: Pick<WithdrawSimulationParams, 'amounts' | 'decimals' | 'supply' | 'maxAmounts' | 'mode'>) => {
  validateLiquidityInputs({ amounts, decimals, supply, isDeposit: false })
  skipWhen(mode !== 'balanced', () => {
    test('root', 'Missing balanced withdrawal amounts', () => {
      enforce(isComplete(amounts)).isTruthy()
    })
  })
  omitWhen(mode === 'balanced', () => validateMaxAmounts({ amounts, maxAmounts }, poolMaxAmountField))
}

const validateBudget = ({
  lpAmount,
  maxLpAmount,
  supply,
  seedLock,
  amountField,
}: { amountField: 'lpAmount' | 'expectedLp' } & Pick<
  WithdrawSimulationParams,
  'lpAmount' | 'maxLpAmount' | 'supply' | 'seedLock'
>) => {
  skipWhen(amountField !== 'lpAmount', () => validateLpAmount(lpAmount))
  skipWhen(amountField !== 'expectedLp', () => {
    test('expectedLp', 'Withdrawal quote is unavailable', () => {
      enforce(lpAmount).isDecimal().gt(0)
    })
  })
  test('maxLpAmount', 'LP balance is unavailable', () => {
    enforce(maxLpAmount).isDecimal().gte(0)
  })
  skipWhen(lpAmount == null || maxLpAmount == null, () => {
    test('maxLpAmount', 'Insufficient LP balance', () => {
      enforce(new BigNumber(lpAmount!).lte(maxLpAmount!)).isTruthy()
    })
  })
  test('seedLock', 'Locked liquidity is unavailable', () => {
    enforce(seedLock).isDecimal().gte(0)
  })
  test('supply', 'Pool supply is unavailable', () => {
    enforce(supply).isDecimal().gt(0)
  })
  skipWhen(lpAmount == null || supply == null || seedLock == null, () => {
    test('supply', 'Withdrawal exceeds the redeemable LP supply', () => {
      enforce(new BigNumber(lpAmount!).lte(decimalMinus(supply!, seedLock!))).isTruthy()
    })
  })
}

const validateMaximumBurn = ({
  lpAmount,
  maximumBurn,
  mode,
}: Pick<WithdrawSimulationParams, 'lpAmount' | 'mode'> & { maximumBurn: Decimal | Nullish }) => {
  test('expectedLp', 'Withdrawal quote is unavailable', () => {
    enforce(maximumBurn).isDecimal().gt(0)
  })
  skipWhen(maximumBurn == null, () => {
    test(
      'expectedLp',
      'Maximum LP required exceeds the available LP balance. Reduce the token amounts.',
      () => {
        enforce(maybes([maximumBurn, lpAmount], (burn, budget) => new BigNumber(burn).lte(budget))).isTruthy()
      },
      'expectedLp',
    )
  })
  omitWhen(mode === 'unbalanced', () => {
    test('expectedLp', 'LP burn does not match the selected LP amount', () => {
      enforce(
        maybes([maximumBurn, lpAmount], (burn, amount) => decimalEqual(burn, decimalRound(amount, LP_TOKEN_DECIMALS))),
      ).isTruthy()
    })
  })
}

const validateOneCoinSelection = (
  { mode, tokenIndex, amounts }: WithdrawSimulationParams,
  field: 'root' | 'quotedAmount' = 'root',
) => {
  skipWhen(mode !== 'one-coin', () => {
    test(field, 'One-coin withdrawal requires a single token output', () => {
      enforce(
        maybes(
          [tokenIndex, amounts],
          (index, amounts) => Number.isInteger(index) && index >= 0 && index < amounts.length,
        ),
      ).isTruthy()
      enforce(
        amounts?.every((amount, index) =>
          index === tokenIndex ? +(amount || '0') > 0 : decimalEqual(amount || '0', '0'),
        ),
      ).isTruthy()
    })
  })
}

const validateWithdrawBudget = ({
  lpAmount,
  maxLpAmount,
  supply,
  seedLock,
  mode,
  expectedLp,
  slippage,
}: WithdrawSimulationParams) => {
  const isExactBurn = mode !== 'unbalanced'
  const maximumBurn = isExactBurn ? expectedLp : maybes([expectedLp, slippage], calculateMaximumBurn)
  validateBudget({
    lpAmount: isExactBurn ? lpAmount : maximumBurn,
    maxLpAmount,
    supply,
    seedLock,
    amountField: mode === 'balanced' ? 'lpAmount' : 'expectedLp',
  })
  validateMaximumBurn({ lpAmount: isExactBurn ? lpAmount : maxLpAmount, maximumBurn, mode })
}

/** Keep the editable form and the submitted transaction on the same amount and budget checks. */
const validateWithdrawAmounts = (params: WithdrawSimulationParams) => {
  validateSlippage({ slippage: params.slippage })
  validateOutputs(params)
  validateOneCoinSelection(params)
}

export const advancedWithdrawFormValidationSuite = createValidationSuite((values: AdvancedWithdrawFormValues) => {
  const params = getAdvancedWithdrawParams(values)
  validateWithdrawAmounts(params)
  validateWithdrawBudget(params)
})

export const oneCoinWithdrawFormValidationSuite = createValidationSuite((values: OneCoinWithdrawFormValues) => {
  const { amount, poolReserve, slippage, decimals, tokenIndex } = values
  const precision = decimals?.[tokenIndex]
  const params = getOneCoinWithdrawParams(values)
  validateSlippage({ slippage })
  test('decimals', 'Token precision is unavailable', () => {
    enforce(precision).isNumber().condition(Number.isInteger).gte(0)
  })
  test('quotedAmount', 'Withdrawal quote is unavailable', () => {
    enforce(values.quotedAmount).isDecimal().gt(0)
  })
  validateAmount('amount', amount, true)
  test('amount', 'Enter an amount to withdraw', () => {
    enforce(amount).isDecimal({ decimal_digits: '0,' }).gt(0)
  })
  skipWhen(amount == null || precision == null, () => {
    test('decimals', 'Amount exceeds token decimal precision', () => {
      enforce(amount).isDecimal({ decimal_digits: `0,${precision}` })
    })
  })
  test('poolReserve', 'Pool reserve is unavailable', () => {
    enforce(poolReserve).isDecimal().gte(0)
  })
  test('poolReserve', 'Amount exceeds the maximum withdrawal', () => {
    enforce(maybes([amount, poolReserve], (amount, reserve) => new BigNumber(amount).lte(reserve))).isTruthy()
  })
  validateWithdrawBudget(params)
  validateOneCoinSelection(params, 'quotedAmount')
})

const validateWithdrawQuote = (params: WithdrawSimulationParams) => {
  validateWithdrawBudget(params)
  test('root', 'Withdrawal is too small to burn LP', () => {
    enforce(params.expectedLp).isDecimal().gt(0)
  })
}

const validateWithdraw = (params: WithdrawSimulationQuery) => {
  validatePool(params)
  validateAccount(params.account)
  validateWithdrawAmounts(params)
  validateWithdrawQuote(params)
}

export const withdrawSimulationValidationSuite = createValidationSuite(validateWithdraw)
export const withdrawValidationSuite = createValidationSuite(validateWithdraw)

export const withdrawOneCoinQuoteValidationSuite = createValidationSuite((params: WithdrawOneCoinParams) => {
  validatePool(params)
  validateOneCoinWithdrawQuote(params)
})
