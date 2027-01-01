import { test } from 'vest'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { CLAIM_FEES_TOKENS, type ClaimFeesParams } from './claim-fees.types'

export const claimFeesValidationSuite = createValidationSuite(({ chainId, userAddress, token }: ClaimFeesParams) => {
  curveApiValidationGroup({ chainId })
  userAddressValidationGroup({ userAddress })
  test('token', t`Select a valid fee token`, () => {
    enforce(token).inside([...CLAIM_FEES_TOKENS])
  })
})
