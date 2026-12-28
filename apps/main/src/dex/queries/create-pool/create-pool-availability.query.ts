import { fetchNetworks } from '@/dex/entities/networks'
import { TwoCryptoImplementation } from '@curvefi/api/lib/constants/twoCryptoImplementations'
import { queryFactory } from '@ui/features/queries/factory'
import { getSupportedTokenCounts, STABLE_NG_IMPLEMENTATION_INDEX } from './create-pool.constants'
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
    const tokenCountsByType = getSupportedTokenCounts(network)
    const tokenCounts = poolType
      ? tokenCountsByType[poolType]
      : [...new Set(Object.values(tokenCountsByType).flat())].toSorted((a, b) => a - b)
    const implementationIndex =
      poolType &&
      {
        stableswap: STABLE_NG_IMPLEMENTATION_INDEX,
        // Crypto implementations depend on token count: TwoCrypto uses TwoCryptoImplementation.DEFAULT,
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
