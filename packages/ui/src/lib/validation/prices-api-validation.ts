import { group, test } from 'vest'
import type { Chain } from '@curvefi/prices-api'
import type { getPoolV2, getUserPoolPositions } from '@curvefi/prices-api/pools'
import type { Address } from '@primitives/address.utils'
import type { Nullish } from '@primitives/objects.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { pricesApiChainNameValidationGroup } from '@ui/lib/validation/prices-chain-validation'
import type { FieldsOf } from '@ui/lib/validation/types'

export const pricesApiChainIdValidationGroup = ({ chainId }: FieldsOf<{ chainId: number }>) =>
  group('chainValidation', () => {
    test('chainId', () => {
      enforce(chainId).message('Chain ID is required').isNotEmpty().message('Invalid chain ID').isNumber()
    })
  })

export const pricesApiChainIdValidationSuite = createValidationSuite(pricesApiChainIdValidationGroup)

type ContractParams = FieldsOf<{ blockchainId: Chain; contractAddress: Address }>

export const pricesApiContractValidationGroup = ({ blockchainId, contractAddress }: ContractParams) =>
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

const apiAddressValidation = (field: string, address: string | Nullish) => {
  test(field, () => {
    enforce(address).message('Address is required').isNotEmpty().message('Invalid address').isAddress()
  })
}

export const poolApiValidationSuite = createValidationSuite(
  ({ chainId, poolAddress }: FieldsOf<Parameters<typeof getPoolV2>[0]>) => {
    pricesApiChainIdValidationGroup({ chainId })
    apiAddressValidation('poolAddress', poolAddress)
  },
)

export const userPoolApiValidationSuite = createValidationSuite(
  ({ chainId, userAddress }: FieldsOf<Pick<Parameters<typeof getUserPoolPositions>[0], 'chainId' | 'userAddress'>>) => {
    pricesApiChainIdValidationGroup({ chainId })
    apiAddressValidation('userAddress', userAddress)
  },
)
