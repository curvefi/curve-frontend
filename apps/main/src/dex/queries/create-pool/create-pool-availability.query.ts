import { fetchNetworks } from '@/dex/entities/networks'
import { TwoCryptoImplementation } from '@curvefi/api/lib/constants/twoCryptoImplementations'
import { notFalsy } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { createPoolAvailabilityValidationSuite } from './create-pool.validation'
import type { CreatePoolAvailabilityParams, CreatePoolAvailabilityQuery } from './types'

/** Factory support comes from network configuration, including dynamically discovered lite networks. */
export const {
  useQuery: useCreatePoolAvailability,
  fetchQuery: fetchCreatePoolAvailability,
  getQueryOptions: getCreatePoolAvailabilityQueryOptions,
} = queryFactory({
  queryKey: ({ chainId, poolType }: CreatePoolAvailabilityParams) =>
    ({ name: 'createPoolAvailability', chainId, poolType }) as const,
  queryFn: async ({ chainId, poolType }: CreatePoolAvailabilityQuery) => {
    const network = (await fetchNetworks())[chainId]
    const tokenCountsByType = {
      stableswap: network?.stableswapFactory ? [2, 3, 4, 5, 6, 7, 8] : [],
      cryptoswap: notFalsy(network?.twocryptoFactory && 2, network?.tricryptoFactory && 3),
      fxswap: notFalsy(network?.fxswapFactory && network.twocryptoFactory && 2),
    }
    const tokenCounts = poolType
      ? tokenCountsByType[poolType]
      : [...new Set(Object.values(tokenCountsByType).flat())].toSorted((a, b) => a - b)
    const implementationIndex =
      poolType &&
      {
        stableswap: 0,
        // Crypto implementations depend on token count: TwoCrypto defaults to 0,
        // while curve-js selects TriCrypto's implementation for the current network.
        cryptoswap: undefined,
        fxswap: TwoCryptoImplementation.FX_REGULAR_50_PERCENT,
      }[poolType]
    return {
      isAvailable: !!poolType && tokenCounts.length > 0,
      tokenCounts,
      supportsMetapools: poolType === 'stableswap' && !!network?.stableswapFactory,
      implementationIndex: tokenCounts.length ? implementationIndex : undefined,
    }
  },
  validationSuite: createPoolAvailabilityValidationSuite,
  category: 'dex.createPool',
})
