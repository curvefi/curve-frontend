import { omitWhen, test } from 'vest'
import { STELLAR_POOL_LIMITS as limits } from '@/stellar/features/create-pool/constants'
import type { SwapParams, SwapQuoteParams } from '@/stellar/features/swap/types'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe, maybes } from '@primitives/objects.utils'
import { SWAP_FIELDS, type SwapAmountField, type SwapFormValues } from '@ui/features/pool-forms/swap/swap-form.utils'
import { calculateMinimumReceived } from '@ui/features/pool-forms/swap/swap.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'
import { validateAmount } from './liquidity.validation'
import { validateAccount, validatePool } from './pool.validation'

type SwapInputs = Pick<SwapQuoteParams, 'fromIndex' | 'toIndex' | 'inputAmount' | 'outputAmount' | 'decimals'>

const validateTokens = ({ fromIndex, toIndex, decimals }: SwapInputs) => {
  test('decimals', 'Token decimals are unavailable', () => {
    enforce(decimals?.length).isNumber().lte(limits.tokens.max)
    decimals?.forEach(precision => enforce(precision).isNumber())
  })
  test('fromIndex', 'Select different pool tokens', () => {
    enforce(fromIndex)
      .isNumber()
      .equals(maybe(fromIndex, Math.trunc))
      .gte(0)
      .lt(decimals?.length ?? NaN)
      .notEquals(toIndex)
  })
  test('toIndex', 'Select a receiving token', () => {
    enforce(toIndex)
      .isNumber()
      .equals(maybe(toIndex, Math.trunc))
      .gte(0)
      .lt(decimals?.length ?? NaN)
  })
}

const validateSwapAmount = ({ inputAmount, outputAmount }: SwapInputs, field: SwapAmountField) => {
  const amount = { inputAmount, outputAmount }[field]
  test(field, 'Enter an amount to swap', () => {
    enforce(amount).isDecimal().gt(0)
  })
  validateAmount(field, amount)
}

const validateBalance = ({ inputAmount, maxAmount }: Pick<SwapParams, 'inputAmount' | 'maxAmount'>) => {
  test('maxAmount', 'Wallet balance is unavailable', () => {
    enforce(maxAmount).isDecimal().gte(0)
  })
  omitWhen(maxAmount == null, () => {
    test('maxAmount', 'Insufficient token balance', () => {
      enforce(+(inputAmount || '0')).lte(maxAmount!)
    })
  })
}

const validateReserve = ({ outputAmount, maxOutput }: Pick<SwapQuoteParams, 'outputAmount' | 'maxOutput'>) => {
  test('maxOutput', 'Pool reserve is unavailable', () => {
    enforce(maxOutput).isDecimal().gte(0)
  })
  test('maxOutput', 'Amount must be less than the available pool reserve', () => {
    enforce(+(outputAmount || '0')).lt(maybe(maxOutput, value => +value) ?? NaN)
  })
}

export const swapQuoteValidationSuite = createValidationSuite(
  ({ network, pool, editedSide, ...values }: SwapQuoteParams) => {
    validatePool({ network, pool })
    validateTokens(values)
    test('editedSide', 'Select an amount to edit', () => {
      enforce(editedSide).inside(['pay', 'receive'])
    })
    maybe(editedSide, side => validateSwapAmount(values, SWAP_FIELDS[side].amountField))
    omitWhen(editedSide !== 'receive', () => validateReserve(values))
  },
)

const validateQuote = ({ expectedOutput, slippage, decimals, toIndex }: SwapParams) => {
  validateSlippage({ slippage })
  const minimum = maybes(
    [expectedOutput, slippage, maybe(toIndex, index => decimals?.[index])],
    calculateMinimumReceived,
  )
  test('expectedOutput', 'Swap quote is unavailable', () => {
    enforce(expectedOutput).isDecimal().gt(0)
  })
  test('expectedOutput', 'Minimum received must be positive', () => {
    enforce(minimum).isDecimal().gt(0)
  })
}

export const swapFormValidationSuite = (slippage: Decimal) =>
  createValidationSuite(({ editedSide, ...values }: SwapFormValues) => {
    test('editedSide', 'Select an amount to edit', () => {
      enforce(editedSide).inside(['pay', 'receive'])
    })
    validateTokens(values)
    omitWhen(editedSide !== 'pay' && values.inputAmount == null, () => validateSwapAmount(values, 'inputAmount'))
    omitWhen(editedSide !== 'receive' && values.outputAmount == null, () => validateSwapAmount(values, 'outputAmount'))
    omitWhen(editedSide !== 'receive', () => validateReserve(values))
    validateBalance(values)
    validateQuote({ ...values, slippage })
  })

const validateSwap = ({ network, pool, account, maxAmount, ...values }: SwapParams) => {
  validatePool({ network, pool })
  validateTokens(values)
  validateSwapAmount(values, 'inputAmount')
  validateAccount(account)
  validateBalance({ inputAmount: values.inputAmount, maxAmount })
  validateQuote(values)
}

export const swapValidationSuite = createValidationSuite(validateSwap)
