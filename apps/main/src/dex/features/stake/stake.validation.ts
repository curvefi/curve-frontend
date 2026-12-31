import { test } from 'vest'
import type { UserPoolQuery } from '@evm-ui/queries/query-types'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { userPoolValidationSuite } from '@evm-ui/queries/validation/user-pool-validation'
import type { Decimal } from '@primitives/decimal.utils'
import type { Nullish } from '@primitives/objects.utils'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { decimalGreaterThan } from '@ui/lib/decimal'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'
import type { StakingForm } from './types'

export type StakingQuery = UserPoolQuery & { lpAmount: Decimal }
export type StakingParams = FieldsOf<StakingQuery>

export const validateLpAmount = (lpAmount: Decimal | Nullish, { allowZero = false } = {}) =>
  test('lpAmount', 'Enter a valid LP amount', () => {
    enforce(lpAmount)
      .isDecimal({ decimal_digits: `0,${LP_TOKEN_DECIMALS}` })
      [allowZero ? 'gte' : 'gt'](0)
  })

export const stakingValidationSuite = createValidationSuite((params: StakingParams) => {
  userPoolValidationSuite.run(params)
  curveApiValidationGroup(params, { requireRpc: true })
  validateLpAmount(params.lpAmount)
})

export const stakingFormValidationSuite = createValidationSuite(({ lpAmount, maxLpAmount }: StakingForm) => {
  validateLpAmount(lpAmount)
  test('maxLpAmount', 'LP balance is unavailable', () => {
    enforce(maxLpAmount).isDecimal({ decimal_digits: '0,' })
  })
  if (lpAmount != null && maxLpAmount != null)
    test('maxLpAmount', 'Insufficient LP balance', () => {
      enforce(decimalGreaterThan(lpAmount, maxLpAmount)).isFalsy()
    })
})
