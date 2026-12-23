import { useState } from 'react'
import { getAddress, isAddress } from 'viem'
import { useBasePools } from '@/dex/queries/base-pools.query'
import { useCreatePoolExcludedTokens } from '@/dex/queries/create-pool/excluded-tokens.query'
import { useTokenMetadata } from '@/dex/queries/token-metadata.query'
import { getToken, useTokens } from '@/dex/queries/tokens.query'
import { notFalsyArray, recordEntries } from '@primitives/objects.utils'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery } from '@ui/features/queries/util'
import { cleanValue, useFuzzySearch } from '@ui/hooks/useFuzzySearch'

const SEARCH_KEYS = ['symbol', 'address']

export function useCreatePoolTokenOptions({
  chainId,
  blockchainId: chain,
  allowMeta,
}: {
  chainId: number
  blockchainId: string
  allowMeta: boolean
}) {
  const [tokenSearch, setTokenSearch] = useState('')
  const tokens = useTokens({ chainId })
  const pools = useBasePools({ chainId }, allowMeta)
  const exclusions = useCreatePoolExcludedTokens({ chainId })
  const options = combineQueries([tokens, exclusions], (items, excluded) =>
    recordEntries(items)
      .filter(([address]) => !excluded.has(address))
      .map(([address, token]) => ({ ...token, address, chain }))
      .toSorted((a, b) => (b.volume ?? 0) - (a.volume ?? 0)),
  )
  const search = tokenSearch.trim()
  const searchAddress = isAddress(search, { strict: false }) ? getAddress(search) : undefined
  const matches = useFuzzySearch(notFalsyArray(options.data), cleanValue(search), SEARCH_KEYS)
  const tokenAddress =
    searchAddress && exclusions.data?.has(searchAddress) === false && !tokens.data?.[searchAddress]
      ? searchAddress
      : undefined
  const metadata = useTokenMetadata({ chainId, tokenAddress })

  return {
    tokenSearch,
    onTokenSearch: setTokenSearch,
    tokenOptions: tokenAddress
      ? mapQuery(metadata, token => [{ ...token, chain }])
      : mapQuery(options, () => matches.filter(token => !token.lp || token.address === searchAddress)),
    lpTokenOptions: mapQuery(options, items => items.filter(token => token.lp)),
    metapoolOptions: allowMeta
      ? combineQueries([pools, exclusions], (items, excluded) =>
          items
            .filter(({ token, coins }) => [token, ...coins].every(address => !excluded.has(getAddress(address))))
            .map(({ token, pool, name, coins }) => ({
              address: getAddress(token),
              chain,
              // The router may not list the base LP token.
              symbol: getToken(tokens.data, token)?.symbol ?? name,
              decimals: LP_TOKEN_DECIMALS,
              basePool: {
                address: getAddress(pool),
                coins: coins.map(address => ({ address: getAddress(address), ...getToken(tokens.data, address) })),
              },
            })),
        )
      : undefined,
  }
}
