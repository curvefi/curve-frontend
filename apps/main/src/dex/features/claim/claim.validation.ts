import { skipWhen, test } from 'vest'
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

const validateTokenAddresses = (field: string, addresses: Address[]) =>
  test(field, 'Valid reward token addresses are required', () => {
    enforce(addresses).isArray().isNotEmpty()
    enforce(addresses?.every(address => isAddress(address))).equals(true)
  })

export type PoolClaimComputed = { crv: Address[]; rewards: Address[] }

export const poolClaimFormValidationSuite = createValidationSuite(({ crv, rewards }: PoolClaimComputed) => {
  skipWhen(!crv?.length, () => validateTokenAddresses('crv', crv))
  skipWhen(!rewards?.length, () => validateTokenAddresses('rewards', rewards))
})

export const poolClaimMutationValidationSuite = createValidationSuite((params: UserPoolParams & PoolClaimVariables) => {
  poolClaimValidationSuite.run(params)
  validateTokenAddresses('tokenAddresses', params.tokenAddresses)
})
