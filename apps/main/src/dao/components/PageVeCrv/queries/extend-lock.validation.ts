import { test } from 'vest'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { t } from '@ui/lib/i18n'
import { DAYS_PER_WEEK } from '@ui/lib/time'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { ExtendLockForm, ExtendLockQuery } from './extend-lock.types'

const validateExtendLockDays = (days: number) => {
  test('days', t`Extend your lock by at least one week`, () => {
    enforce(days).gte(DAYS_PER_WEEK)
  })
}

export const extendLockFormValidationSuite = createValidationSuite(
  ({ utcDate, days, minUnlockDate, maxUnlockDate }: ExtendLockForm) => {
    test('utcDate', t`Select a valid unlock date`, () => {
      enforce(utcDate).isNotEmpty()
    })
    validateExtendLockDays(days)
    test('minUnlockDate', t`Select a valid unlock date`, () => {
      enforce(minUnlockDate).isNotEmpty()
      if (utcDate && minUnlockDate) enforce(utcDate.compare(minUnlockDate)).gte(0)
    })
    test('maxUnlockDate', t`Select a valid unlock date`, () => {
      enforce(maxUnlockDate).isNotEmpty()
      if (utcDate && maxUnlockDate) enforce(utcDate.compare(maxUnlockDate)).lte(0)
    })
  },
)

export const extendLockQueryValidationSuite = createValidationSuite(
  ({ chainId, userAddress, days }: ExtendLockQuery) => {
    curveApiValidationGroup({ chainId })
    userAddressValidationGroup({ userAddress })
    validateExtendLockDays(days)
  },
)
