import { skipWhen, test } from 'vest'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { VECRV_MAX_LOCK_DAYS } from '@evm-ui/utils/vecrv'
import type { Decimal } from '@primitives/decimal.utils'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { CreateLockForm, CreateLockQuery } from './create-lock.types'

const validateCreateLockAmount = (lockedAmount: Decimal | undefined) => {
  test('lockedAmount', t`Enter an amount to lock`, () => {
    enforce(lockedAmount).isNotEmpty()
  })
  test('lockedAmount', t`Enter an amount greater than zero`, () => {
    enforce(lockedAmount).isDecimal().gt(0)
  })
}

const validateCreateLockDays = (days: number) => {
  test('days', t`Select a valid unlock date`, () => {
    enforce(days).gt(0).lte(VECRV_MAX_LOCK_DAYS)
  })
}

export const createLockFormValidationSuite = createValidationSuite(
  ({ lockedAmount, maxLockedAmount, utcDate, days }: CreateLockForm) => {
    validateCreateLockAmount(lockedAmount)
    test('maxLockedAmount', t`CRV balance must be available`, () => {
      enforce(maxLockedAmount).isDecimal()
    })
    skipWhen(lockedAmount == null || maxLockedAmount == null, () => {
      test('maxLockedAmount', t`The maximum lock amount is ${maxLockedAmount}`, () => {
        enforce(lockedAmount).lte(maxLockedAmount!)
      })
    })
    test('utcDate', t`Select a valid unlock date`, () => {
      enforce(utcDate).isNotEmpty()
    })
    validateCreateLockDays(days)
  },
)

const validateCreateLockQueryContext = ({
  chainId,
  userAddress,
  lockedAmount,
}: Pick<CreateLockQuery, 'chainId' | 'userAddress' | 'lockedAmount'>) => {
  curveApiValidationGroup({ chainId })
  userAddressValidationGroup({ userAddress })
  validateCreateLockAmount(lockedAmount)
}

export const createLockApprovalQueryValidationSuite = createValidationSuite(
  (params: Pick<CreateLockQuery, 'chainId' | 'userAddress' | 'lockedAmount'>) => {
    validateCreateLockQueryContext(params)
  },
)

export const createLockQueryValidationSuite = createValidationSuite(({ days, ...params }: CreateLockQuery) => {
  validateCreateLockQueryContext(params)
  validateCreateLockDays(days)
})
