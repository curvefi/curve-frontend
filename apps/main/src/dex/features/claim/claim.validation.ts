import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { userPoolValidationSuite } from '@evm-ui/queries/validation/user-pool-validation'
import { createValidationSuite } from '@ui/lib/validation/lib'

export const poolClaimValidationSuite = createValidationSuite((params: UserPoolParams) => {
  userPoolValidationSuite.run(params)
  curveApiValidationGroup(params, { requireRpc: true })
})
