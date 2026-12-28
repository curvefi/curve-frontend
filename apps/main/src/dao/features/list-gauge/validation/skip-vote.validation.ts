import { test } from 'vest'
import { addressValidationFn, amountValidationFn } from '@evm-ui/queries/validation/basic-validation'
import { decimalCompare } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { SkipVoteForm } from '../types'

const validateListing = ({ gaugeAddress, listing, fee }: Omit<SkipVoteForm, 'balance'>) => {
  test('gaugeAddress', () => addressValidationFn(gaugeAddress))
  test('fee', () => amountValidationFn(fee))
  test('listing', () => {
    enforce(listing).isNotNullish()
    enforce(listing?.isListed)
      .message(t`This gauge is already listed`)
      .isFalsy()
    enforce(listing?.isValid)
      .message(t`This gauge is not eligible for listing`)
      .isTruthy()
    enforce(listing?.paused)
      .message(t`Gauge listing is paused`)
      .isFalsy()
  })
}

export const skipVoteValidationSuite = createValidationSuite(validateListing)

export const skipVoteFormValidationSuite = createValidationSuite((values: SkipVoteForm) => {
  validateListing(values)
  const { balance, fee } = values
  test('balance', t`Insufficient crvUSD balance`, () => {
    enforce(balance && (fee == null || decimalCompare(balance, fee) >= 0)).isTruthy()
  })
})
