import { getToken } from '@curvefi/prices-api/tokens'
import type { ChainNameQuery } from '@evm-ui/queries/query-types'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import type { Address } from '@primitives/address.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { pricesApiChainNameValidationGroup } from '@ui/lib/validation/prices-chain-validation'
import type { FieldsOf } from '@ui/lib/validation/types'

/** The metadata of a token, with the coins and the pool of LP tokens */
export const { useQuery: useTokenMetadata, fetchQuery: fetchTokenMetadata } = queryFactory({
  queryKey: ({ blockchainId, tokenAddress }: FieldsOf<ChainNameQuery & { tokenAddress: Address }>) =>
    ({ name: 'token-metadata', blockchainId, tokenAddress }) as const,
  queryFn: ({ blockchainId, tokenAddress }: ChainNameQuery & { tokenAddress: Address }, options) =>
    getToken(blockchainId, tokenAddress, options),
  validationSuite: createValidationSuite(
    ({ blockchainId, tokenAddress }: FieldsOf<ChainNameQuery & { tokenAddress: Address }>) => {
      pricesApiChainNameValidationGroup({ blockchainId })
      evmAddressValidationGroup({ evmAddress: tokenAddress, fieldName: 'tokenAddress' })
    },
  ),
  category: 'llamalend.marketParams',
})
