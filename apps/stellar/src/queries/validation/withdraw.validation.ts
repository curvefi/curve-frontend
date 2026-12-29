import { BigNumber } from 'bignumber.js'
import { omitWhen, test } from 'vest'
import type {
  WithdrawOneCoinParams,
  WithdrawSimulationParams,
  WithdrawSimulationQuery,
} from '@/stellar/features/withdraw/types'
import { calculateMaximumBurn, getMaxWithdrawLp } from '@/stellar/lib/amounts'
import { isComplete } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { LP_TOKEN_DECIMALS, poolMaxAmountField } from '@ui/features/pool-forms/pool-form.utils'
import {
  getAdvancedWithdrawParams,
  getOneCoinWithdrawParams,
  type AdvancedWithdrawFormValues,
  type OneCoinWithdrawFormValues,
  type WithdrawMode,
} from '@ui/features/pool-forms/withdraw/withdraw-form.utils'
import { validateOneCoinWithdrawQuote } from '@ui/features/pool-forms/withdraw/withdraw.validation'
import { decimalEqual, decimalRound } from '@ui/lib/decimal'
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
  omitWhen(mode !== 'balanced', () => {
    test('root', 'Missing balanced withdrawal amounts', () => {
      enforce(isComplete(amounts)).isTruthy()
    })
  })
  omitWhen(mode === 'balanced', () => validateMaxAmounts({ amounts, maxAmounts }, poolMaxAmountField))
}

const exactBurn = ({ lpAmount, expectedLp }: WithdrawSimulationParams) => ({
  lpAmount,
  maximumBurn: expectedLp,
  balanceError: 'Insufficient LP balance',
})

const budgetByMode = {
  balanced: exactBurn,
  'one-coin': exactBurn,
  unbalanced: ({ expectedLp, slippage }: WithdrawSimulationParams) => {
    // Custom withdrawals must cover the full burn allowed by slippage.
    const maximumBurn = maybes([expectedLp, slippage], calculateMaximumBurn)
    return {
      lpAmount: maximumBurn,
      maximumBurn,
      balanceError: 'Maximum LP required exceeds the available LP balance. Reduce the token amounts.',
    }
  },
}

const validateLpLimits = ({
  lpAmount,
  maxLpAmount,
  supply,
  seedLock,
  balanceError,
}: Pick<WithdrawSimulationParams, 'lpAmount' | 'maxLpAmount' | 'supply' | 'seedLock'> & { balanceError: string }) => {
  test('maxLpAmount', 'LP balance is unavailable', () => {
    enforce(maxLpAmount).isDecimal().gte(0)
  })
  omitWhen(lpAmount == null || maxLpAmount == null, () => {
    test('maxLpAmount', balanceError, () => {
      enforce(new BigNumber(lpAmount!).lte(maxLpAmount!)).isTruthy()
    })
  })
  test('seedLock', 'Locked liquidity is unavailable', () => {
    enforce(seedLock).isDecimal().gte(0)
  })
  test('supply', 'Pool supply is unavailable', () => {
    enforce(supply).isDecimal().gt(0)
  })
  omitWhen(lpAmount == null || supply == null || seedLock == null, () => {
    test('supply', 'Withdrawal exceeds the redeemable LP supply', () => {
      enforce(new BigNumber(lpAmount!).lte(getMaxWithdrawLp(supply!, seedLock!))).isTruthy()
    })
  })
}

const ONE_COIN_SELECTION_ERROR = 'One-coin withdrawal requires a single token output'

const enforceOneCoinSelection = ({ tokenIndex, amounts }: WithdrawSimulationParams) => {
  enforce(
    maybes([tokenIndex, amounts], (index, amounts) => Number.isInteger(index) && index >= 0 && index < amounts.length),
  ).isTruthy()
  enforce(
    amounts?.every((amount, index) => (index === tokenIndex ? +(amount || '0') > 0 : decimalEqual(amount || '0', '0'))),
  ).isTruthy()
}

const validateWithdrawBudget = (params: WithdrawSimulationParams & { mode: WithdrawMode }) => {
  const { mode, maxLpAmount, supply, seedLock } = params
  const { lpAmount, maximumBurn, balanceError } = budgetByMode[mode](params)
  omitWhen(mode !== 'balanced', () => validateLpAmount(lpAmount))
  test('expectedLp', 'Withdrawal quote is unavailable', () => {
    enforce(maximumBurn).isDecimal().gt(0)
  })
  omitWhen(mode === 'unbalanced', () => {
    test('expectedLp', 'LP burn does not match the selected LP amount', () => {
      enforce(lpAmount).isDecimal().gt(0)
      enforce(
        maybes([maximumBurn, lpAmount], (burn, amount) => decimalEqual(burn, decimalRound(amount, LP_TOKEN_DECIMALS))),
      ).isTruthy()
    })
  })
  validateLpLimits({ lpAmount, maxLpAmount, supply, seedLock, balanceError })
}

/** Keep the editable form and the submitted transaction on the same amount and budget checks. */
const validateWithdrawAmounts = (params: WithdrawSimulationParams) => {
  validateSlippage({ slippage: params.slippage })
  validateOutputs(params)
}

export const advancedWithdrawFormValidationSuite = (slippage: Decimal) =>
  createValidationSuite((values: AdvancedWithdrawFormValues) => {
    const params = getAdvancedWithdrawParams({ ...values, slippage })
    validateWithdrawAmounts(params)
    validateWithdrawBudget(params)
  })

export const oneCoinWithdrawFormValidationSuite = (slippage: Decimal) =>
  createValidationSuite((values: OneCoinWithdrawFormValues) => {
    const { amount, poolReserve, decimals, tokenIndex } = values
    const precision = decimals?.[tokenIndex]
    const params = getOneCoinWithdrawParams({ ...values, slippage })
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
    omitWhen(amount == null || precision == null, () => {
      test('decimals', 'Amount exceeds token decimal precision', () => {
        enforce(amount).isDecimal({ decimal_digits: `0,${precision}` })
      })
    })
    test('poolReserve', 'Pool reserve is unavailable', () => {
      enforce(poolReserve).isDecimal().gte(0)
    })
    omitWhen(amount == null || poolReserve == null, () => {
      test('poolReserve', 'Amount exceeds the maximum withdrawal', () => {
        enforce(new BigNumber(amount!).lte(poolReserve!)).isTruthy()
      })
    })
    validateWithdrawBudget(params)
    test('quotedAmount', ONE_COIN_SELECTION_ERROR, () => enforceOneCoinSelection(params))
  })

const validateWithdrawQuote = (params: WithdrawSimulationQuery) => {
  validateWithdrawBudget(params)
  test('root', 'Withdrawal is too small to burn LP', () => {
    enforce(params.expectedLp).isDecimal().gt(0)
  })
}

const validateWithdraw = (params: WithdrawSimulationQuery) => {
  validatePool(params)
  validateAccount(params.account)
  validateWithdrawAmounts(params)
  omitWhen(params.mode !== 'one-coin', () => {
    test('root', ONE_COIN_SELECTION_ERROR, () => enforceOneCoinSelection(params))
  })
  validateWithdrawQuote(params)
}

export const withdrawSimulationValidationSuite = createValidationSuite(validateWithdraw)
export const withdrawValidationSuite = createValidationSuite(validateWithdraw)

export const withdrawOneCoinQuoteValidationSuite = createValidationSuite((params: WithdrawOneCoinParams) => {
  validatePool(params)
  validateOneCoinWithdrawQuote(params)
})
