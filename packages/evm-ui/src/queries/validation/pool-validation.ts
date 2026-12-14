import { group, test } from 'vest'
import type { PoolParams } from '@evm-ui/queries/query-types'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { curveApiValidationGroup } from './curve-api-validation'

export const poolValidationGroup = ({ chainId, poolAddress }: PoolParams) =>
  group('poolValidation', () => {
    chainValidationGroup({ chainId })

    test('poolAddress', () => {
      enforce(poolAddress)
        .message('Pool address is required')
        .isNotEmpty()
        .message('Invalid pool address')
        .isEvmAddress()
    })
  })

export const poolValidationSuite = createValidationSuite(poolValidationGroup)

export const curvePoolValidationGroup = (params: PoolParams) => {
  chainValidationGroup(params)
  curveApiValidationGroup(params)
  poolValidationGroup(params)
}

export const curvePoolValidationSuite = createValidationSuite(curvePoolValidationGroup)

export const curvePoolWithRpcValidationSuite = createValidationSuite((params: PoolParams) => {
  poolValidationGroup(params)
  curveApiValidationGroup(params, { requireRpc: true })
})
