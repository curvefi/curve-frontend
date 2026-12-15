import { test } from 'vest'
import { isAddress } from 'viem'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { userPoolValidationSuite } from '@evm-ui/queries/validation/user-pool-validation'
import type { Address } from '@primitives/address.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'

export const poolClaimValidationSuite = createValidationSuite((params: UserPoolParams) => {
  userPoolValidationSuite.run(params)
  curveApiValidationGroup(params, { requireRpc: true })
})

export type PoolClaimVariables = { tokenAddresses: Address[] }

export const poolClaimMutationValidationSuite = createValidationSuite((params: UserPoolParams & PoolClaimVariables) => {
  poolClaimValidationSuite.run(params)
  test('tokenAddresses', 'Valid reward token addresses are required', () => {
    enforce(params.tokenAddresses).isArray().isNotEmpty()
    enforce(params.tokenAddresses?.every(address => isAddress(address))).equals(true)
  })
})
