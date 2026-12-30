import { isAddressEqual } from 'viem'
import { getRefuelPools } from '@curvefi/prices-api/refuel'
import type { ChainNameParams, ChainNameQuery } from '@evm-ui/queries/query-types'
import type { Address } from '@primitives/address.utils'
import { type Nullish, maybe } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { mapQuery } from '@ui/features/queries/util'
import { pricesApiChainValidationSuite } from '@ui/lib/validation/prices-chain-validation'

const { useQuery: useRefuelPools } = queryFactory({
  queryKey: ({ blockchainId }: ChainNameParams) => ({ name: 'getRefuelPools', blockchainId }) as const,
  queryFn: async ({ blockchainId }: ChainNameQuery, options) => getRefuelPools(blockchainId, options),
  validationSuite: pricesApiChainValidationSuite,
  category: 'dex.pools',
})

type RefuelPoolParams = ChainNameParams & { poolAddress: Address | Nullish }

export const useRefuelPool = ({ blockchainId, poolAddress }: RefuelPoolParams) =>
  mapQuery(useRefuelPools({ blockchainId }), data =>
    maybe(poolAddress, poolAddress => data.pools.find(pool => isAddressEqual(poolAddress, pool.address))),
  )
