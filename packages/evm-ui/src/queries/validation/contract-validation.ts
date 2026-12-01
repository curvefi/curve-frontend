import { group, test } from 'vest'
import type { Chain } from '@curvefi/prices-api'
import type { getPoolV2, getUserPoolPositions } from '@curvefi/prices-api/pools'
import type { Address } from '@primitives/address.utils'
import type { Nullish } from '@primitives/objects.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'
import { chainValidationGroup } from './chain-validation'
import { pricesApiChainNameValidationGroup } from './prices-chain-validation'

type ContractParams = FieldsOf<{ blockchainId: Chain; contractAddress: Address }>

export const contractValidationGroup = ({ blockchainId, contractAddress }: ContractParams) =>
  group('contractValidation', () => {
    pricesApiChainNameValidationGroup({ blockchainId })

    test('contractAddress', () => {
      enforce(contractAddress)
        .isNotEmpty()
        .message('Contract address is required')
        .isAddress()
        .isNotZeroAddress()
        .message('Invalid contract address')
    })
  })

export const contractValidationSuite = createValidationSuite(contractValidationGroup)

const apiAddressValidation = (field: string, address: string | Nullish) => {
  test(field, () => {
    enforce(address).message('Address is required').isNotEmpty().message('Invalid address').isAddress()
  })
}

export const poolApiValidationSuite = createValidationSuite(
  ({ chainId, poolAddress }: FieldsOf<Parameters<typeof getPoolV2>[0]>) => {
    chainValidationGroup({ chainId })
    apiAddressValidation('poolAddress', poolAddress)
  },
)

export const userPoolApiValidationSuite = createValidationSuite(
  ({ chainId, userAddress }: FieldsOf<Pick<Parameters<typeof getUserPoolPositions>[0], 'chainId' | 'userAddress'>>) => {
    chainValidationGroup({ chainId })
    apiAddressValidation('userAddress', userAddress)
  },
)
