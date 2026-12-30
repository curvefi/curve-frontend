import { skipWhen, test } from 'vest'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import type { Decimal } from '@primitives/decimal.utils'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { IncreaseLockForm, IncreaseLockQuery } from './increase-lock.types'

const validateIncreaseLockAmount = (lockedAmount: Decimal | undefined) => {
  test('lockedAmount', t`Enter an amount to lock`, () => {
    enforce(lockedAmount).isNotEmpty()
  })
  test('lockedAmount', t`Enter an amount greater than zero`, () => {
    enforce(lockedAmount).isDecimal().gt(0)
  })
}

export const increaseLockFormValidationSuite = createValidationSuite(
  ({ lockedAmount, maxLockedAmount }: IncreaseLockForm) => {
    validateIncreaseLockAmount(lockedAmount)
    test('maxLockedAmount', t`CRV balance must be available`, () => {
      enforce(maxLockedAmount).isDecimal()
    })
    skipWhen(lockedAmount == null || maxLockedAmount == null, () => {
      test('maxLockedAmount', t`The maximum lock amount is ${maxLockedAmount}`, () => {
        enforce(lockedAmount).lte(maxLockedAmount!)
      })
    })
  },
)

const validateIncreaseLockQueryContext = ({ chainId, userAddress, lockedAmount }: IncreaseLockQuery) => {
  curveApiValidationGroup({ chainId })
  userAddressValidationGroup({ userAddress })
  validateIncreaseLockAmount(lockedAmount)
}

export const increaseLockQueryValidationSuite = createValidationSuite((params: IncreaseLockQuery) => {
  validateIncreaseLockQueryContext(params)
})
