import { getAddress } from 'viem'
import { requireLib } from '@evm-ui/features/connect-wallet'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { TokenParams, TokenQuery } from '@evm-ui/queries/query-types'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { tokenValidationGroup } from '@evm-ui/queries/validation/token-validation'
import { assert } from '@primitives/objects.utils'
import { createValidationSuite } from '@ui/lib/validation/lib'

/** Resolve tokens entered by address, even when they are absent from the router's token list. */
export const {
  useQuery: useTokenMetadata,
  fetchQuery: fetchTokenMetadata,
  getQueryOptions: getTokenMetadataQueryOptions,
} = hydratedQueryFactory({
  queryKey: ({ chainId, tokenAddress }: TokenParams) => ({ name: 'tokenMetadata', chainId, tokenAddress }) as const,
  queryFn: async ({ tokenAddress }: TokenQuery) => {
    const address = getAddress(tokenAddress)
    const [metadata] = await requireLib('curveApi').getCoinsData(address)
    const { symbol, decimals } = assert(metadata, 'Token metadata is unavailable')
    return { address, symbol, decimals }
  },
  validationSuite: createValidationSuite((params: TokenParams) => {
    tokenValidationGroup(params)
    curveApiValidationGroup(params, { requireRpc: true })
  }),
  category: 'dex.poolParams',
})
