import { each, include, skipWhen, test } from 'vest'
import type { DepositMutationParams, DepositParams } from '@/stellar/features/deposit/types'
import { validateAccount, validatePool } from '@/stellar/queries/validation/pool.validation'
import type { Decimal } from '@primitives/decimal.utils'
import {
  getDepositAmounts,
  poolAmountField,
  poolMaxAmountField,
  type PoolDepositForm,
} from '@ui/features/pool-forms/pool-form.utils'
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
    validateLiquidityInputs({ ...inputs, isDeposit: true })
    validateFundedInputs(inputs)
    validateAccount(account)
    validateSlippage({ slippage, minimum: 0 }) // the initial deposit after pool creation forces slippage 0
    validateExpectedLp(expectedLp)
  },
)

type DepositInputs = Pick<DepositParams, 'amounts' | 'maxAmounts'>

const validateFundedInputs = ({ amounts, maxAmounts }: DepositInputs) => {
  each(amounts ?? [], (amount, i) => {
    const field = poolMaxAmountField(i)
    const maxAmount = maxAmounts?.[i]
    skipWhen(Number(amount ?? 0) <= 0, () => {
      test(field, 'Wallet balance is unavailable', () => {
        enforce(maxAmount).isDecimal().gte(0)
      })
      skipWhen(maxAmount == null, () => {
        test(field, 'Insufficient token balance', () => {
          enforce(amount).lte(maxAmount!)
        })
      })
    })
  })
}

export const depositFormValidationSuite = (slippage: Decimal) =>
  createValidationSuite(({ decimals, isSeed, expectedLp, amounts: inputAmounts, maxAmounts }: PoolDepositForm) => {
    const amounts = getDepositAmounts(inputAmounts)
    amounts?.forEach((_, index) => {
      include(poolAmountField(index)).when('amounts')
      include(poolMaxAmountField(index)).when('maxAmounts')
    })
    validateSlippage({ slippage })
    validateExpectedLp(expectedLp)
    validateLiquidityInputs({ amounts, decimals, isSeed, isDeposit: true })
    validateFundedInputs({ amounts, maxAmounts })
  })

const validateTokens = ({ tokens }: Pick<DepositMutationParams, 'tokens'>) => {
  enforce(tokens?.length).isNumber().gt(0)
}

export const depositMutationValidationSuite = createValidationSuite((params: DepositMutationParams) => {
  depositValidationSuite.run(params)
  validateTokens(params)
  skipWhen(!params.seedOnly, () => {
    test('isSeed', "This pool already has liquidity. Use the pool's deposit form to continue.", () => {
      enforce(params.isSeed).equals(true)
    })
  })
})
