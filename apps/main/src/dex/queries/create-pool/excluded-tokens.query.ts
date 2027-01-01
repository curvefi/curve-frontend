import { type Address, ethAddress, getAddress, zeroAddress } from 'viem'
import { CREATE_DISABLED_TOKENS, CREATE_NATIVE_TOKEN_ALIASES } from '@/dex/constants'
import { requireLib } from '@evm-ui/features/connect-wallet'
import { blacklist } from '@evm-ui/features/select-token/blacklist'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { ChainParams, ChainQuery } from '@evm-ui/queries/query-types'
import { curveApiValidationSuite } from '@evm-ui/queries/validation/curve-api-validation'
import { notFalsyArray, recordValues } from '@primitives/objects.utils'

export const { useQuery: useCreatePoolExcludedTokens } = hydratedQueryFactory({
  queryKey: ({ chainId }: ChainParams) => ({ name: 'createPoolExcludedTokens', chainId }) as const,
  // eslint-disable-next-line @typescript-eslint/require-await -- reused SDK hydration and error handling via hydratedQueryFactory
  queryFn: async ({ chainId }: ChainQuery) => {
    const pools = recordValues(requireLib('curveApi').getPoolsData()).map(pool => ({
      lpToken: getAddress(pool.token_address),
      coins: [...pool.underlying_coin_addresses, ...pool.wrapped_coin_addresses].map(coin => getAddress(coin)),
    }))

    /** Pools can hold other pools' LP tokens. Repeat recursively until no new LP tokens are excluded. **/
    const includeLpTokens = (addresses: readonly Address[]): readonly Address[] => {
      const lpTokens = pools.filter(
        ({ lpToken, coins }) => !addresses.includes(lpToken) && coins.some(coin => addresses.includes(coin)),
      )
      return lpTokens.length ? includeLpTokens([...addresses, ...lpTokens.map(t => t.lpToken)]) : addresses
    }

    return new Set([
      ...includeLpTokens(
        notFalsyArray(
          CREATE_DISABLED_TOKENS[chainId],
          blacklist.map(token => token.address),
        ),
      ),
      ...notFalsyArray([getAddress(ethAddress), zeroAddress], CREATE_NATIVE_TOKEN_ALIASES[chainId]),
    ])
  },
  validationSuite: curveApiValidationSuite,
  category: 'global.no-persist',
})
