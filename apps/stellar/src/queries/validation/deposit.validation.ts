import { each, skipWhen, test } from 'vest'
import type { DepositForm, DepositMutationParams, DepositParams } from '@/stellar/features/deposit/types'
import { validateAccount, validatePool } from '@/stellar/queries/validation/pool.validation'
import { maybe, notFalsyArray } from '@primitives/objects.utils'
import { poolMaxAmountField, getPoolAmounts } from '@ui/features/pool-forms/pool-form.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'
import { validateLiquidityInputs } from './liquidity.validation'

const validateExpectedLp = (expectedLp: DepositParams['expectedLp']) =>
  test('expectedLp', 'Deposit must leave LP after the permanent seed lock', () => {
    enforce(expectedLp).isDecimal().gt(0)
  })

export const depositValidationSuite = createValidationSuite(
  ({ pool, network, account, expectedLp, slippage, ...inputs }: DepositParams) => {
    validatePool({ pool, network })
    validateFundedInputs(inputs)
    validateAccount(account)
    validateSlippage({ slippage, minimum: 0 }) // the initial deposit after pool creation forces slippage 0
    validateExpectedLp(expectedLp)
  },
)

type DepositInputs = Pick<DepositParams, 'amounts' | 'decimals' | 'supply' | 'maxAmounts'>

// Shared by disconnected quotes and form validation. Fee simulation also needs wallet balances.
const validateInputs = ({ amounts, decimals, supply, maxAmounts }: DepositInputs) => {
  validateLiquidityInputs({ amounts, decimals, supply, isDeposit: true })
  each(notFalsyArray(amounts), (amount, i) => {
    const field = poolMaxAmountField(i)
    maybe(maxAmounts?.[i], maxAmount => {
      test(field, 'Insufficient token balance', () => {
        enforce(amount || '0').lte(maxAmount)
      })
    })
  })
}

const validateFundedInputs = ({ decimals, maxAmounts, ...inputs }: DepositInputs) => {
  validateInputs({ decimals, maxAmounts, ...inputs })
  each(notFalsyArray(decimals), (_, i) => {
    test(poolMaxAmountField(i), 'Wallet balance is unavailable', () => {
      enforce(maxAmounts?.[i]).isDecimal().gte(0)
    })
  })
}

const validateForm = ({ decimals, supply, slippage, expectedLp, isSeed, ...values }: DepositForm) => {
  validateSlippage({ slippage })
  validateExpectedLp(expectedLp)
  test('isSeed', 'Pool supply is unavailable', () => {
    enforce(isSeed).isBoolean()
  })
  validateFundedInputs({
    decimals,
    supply,
    amounts: getPoolAmounts(values, decimals?.length),
    maxAmounts: decimals?.map((_, index) => values[poolMaxAmountField(index)]),
  })
}

export const depositFormValidationSuite = createValidationSuite(validateForm)

const validateTokens = ({ tokens }: Pick<DepositMutationParams, 'tokens'>) => {
  enforce(tokens?.length).isNumber().gt(0)
}

export const depositMutationValidationSuite = createValidationSuite((params: DepositMutationParams) => {
  depositValidationSuite.run(params)
  validateTokens(params)
  skipWhen(!params.isSeed, () => {
    test('supply', "This pool already has liquidity. Use the pool's deposit form to continue.", () => {
      enforce(maybe(params.supply, supply => +supply)).equals(0)
    })
  })
})
