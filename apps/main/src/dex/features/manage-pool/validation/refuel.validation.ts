import { skipWhen, test } from 'vest'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { RefuelForm, RefuelFormValues } from '../types'

const hasAmount = ({ tokenAAmount, tokenBAmount }: RefuelFormValues) => !!tokenAAmount || !!tokenBAmount

const validateTokenAmount = (
  field: 'tokenAAmount' | 'tokenBAmount',
  amount: RefuelFormValues['tokenAAmount'],
  label: string,
) => {
  skipWhen(!amount, () => {
    test(field, t`${label} amount must be greater than 0`, () => {
      enforce(amount).isDecimal().gt(0)
    })
  })
}

const validateRefuelAmounts = (values: RefuelFormValues) => {
  test('tokenAAmount', t`Enter at least one deposit amount`, () => {
    enforce(hasAmount(values)).isTruthy()
  })

  test('tokenBAmount', t`Enter at least one deposit amount`, () => {
    enforce(hasAmount(values)).isTruthy()
  })

  validateTokenAmount('tokenAAmount', values.tokenAAmount, 'Token A')
  validateTokenAmount('tokenBAmount', values.tokenBAmount, 'Token B')
}

export const refuelValidationSuite = createValidationSuite(validateRefuelAmounts)

export const refuelFormValidationSuite = createValidationSuite((values: RefuelForm) => {
  validateRefuelAmounts(values)
  ;(['A', 'B'] as const).forEach(token => {
    const amount = values[`token${token}Amount`]
    const decimals = values[`token${token}Decimals`]
    const max = values[`maxToken${token}Amount`]
    test(`token${token}Decimals`, t`Token decimals are required`, () => {
      enforce(decimals).isNumber().gte(0)
    })
    skipWhen(!amount, () => {
      skipWhen(decimals == null, () => {
        test(`token${token}Amount`, t`Amount exceeds token decimal precision`, () => {
          enforce(amount).isDecimal({ decimal_digits: `0,${decimals}` })
        })
      })
      test(`maxToken${token}Amount`, t`Token balance is required`, () => {
        enforce(max).isDecimal().gte(0)
      })
      skipWhen(max == null, () => {
        test(`maxToken${token}Amount`, t`Insufficient token balance`, () => {
          enforce(amount).lte(max!)
        })
      })
    })
  })
})
