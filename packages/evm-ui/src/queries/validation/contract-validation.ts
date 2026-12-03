import { group, test } from 'vest'
import type { Chain } from '@curvefi/prices-api'
import type { Address } from '@primitives/address.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { pricesApiChainNameValidationGroup } from '@ui/lib/validation/prices-chain-validation'
import type { FieldsOf } from '@ui/lib/validation/types'

type ContractParams = FieldsOf<{ blockchainId: Chain; contractAddress: Address }>

export const contractValidationGroup = ({ blockchainId, contractAddress }: ContractParams) =>
  group('contractValidation', () => {
    pricesApiChainNameValidationGroup({ blockchainId })

    test('contractAddress', () => {
      enforce(contractAddress)
        .isNotEmpty()
        .message('Contract address is required')
        .isEvmAddress()
        .isNotZeroAddress()
        .message('Invalid contract address')
    })
  })

export const contractValidationSuite = createValidationSuite(contractValidationGroup)
