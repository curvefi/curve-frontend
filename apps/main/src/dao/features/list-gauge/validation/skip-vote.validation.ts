import { test } from 'vest'
import { addressValidationFn } from '@evm-ui/queries/validation/basic-validation'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { SkipVoteForm } from '../types'

export const skipVoteValidationSuite = createValidationSuite(({ gaugeAddress, listing }: SkipVoteForm) => {
  test('gaugeAddress', () => addressValidationFn(gaugeAddress))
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
    enforce(listing?.hasBalance)
      .message(t`Insufficient crvUSD balance`)
      .isTruthy()
  })
})
