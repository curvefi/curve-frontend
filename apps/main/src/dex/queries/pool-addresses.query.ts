import type { Address } from 'viem'
import type { ChainParams, ChainQuery } from '@evm-ui/queries/query-types'
import { addQueryString, fetchJson } from '@primitives/fetch.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { chainValidationSuite } from '@ui/lib/validation/chain-validation'

export const { useQuery: usePoolAddresses, reset: resetPoolAddresses } = queryFactory({
  queryKey: ({ chainId }: ChainParams) => ({ name: 'poolAddresses', chainId }) as const,
  queryFn: ({ chainId }: ChainQuery, options) =>
    fetchJson<Address[]>(`/api/router/v1/pools/addresses${addQueryString({ chainId })}`, options),
  validationSuite: chainValidationSuite,
  category: 'dex.pools',
})
