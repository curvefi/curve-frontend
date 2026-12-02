import { group, test } from 'vest'
import type { Chain } from '@curvefi/prices-api'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'

type ChainNameParams = FieldsOf<{ blockchainId: Chain }>

export const pricesApiChainNameValidationGroup = ({ blockchainId }: ChainNameParams) =>
  group('chainNameValidation', () => {
    test('blockchainId', () => {
      enforce(blockchainId)
        .message('Chain name is required')
        .isNotEmpty()
        .message('Invalid chain name')
        .isValidPricesApiChain()
    })
  })

export const pricesApiChainValidationSuite = createValidationSuite((params: ChainNameParams) => {
  pricesApiChainNameValidationGroup(params)
})
