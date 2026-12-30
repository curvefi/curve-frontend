import { useMemo, useState } from 'react'
import { ethAddress, getAddress, isAddress, zeroAddress } from 'viem'
import { useBasePools } from '@/dex/queries/base-pools.query'
import { useTokenMetadata } from '@/dex/queries/token-metadata.query'
import { getToken, useTokens } from '@/dex/queries/tokens.query'
import type { NetworkConfig } from '@/dex/types/main.types'
import { recordEntries } from '@primitives/objects.utils'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { mapQuery } from '@ui/features/queries/util'
import { cleanValue, useFuzzySearch } from '@ui/hooks/useFuzzySearch'

const SEARCH_KEYS = ['symbol', 'address']

export function useCreatePoolTokenOptions(
  { chainId, blockchainId: chain, createDisabledTokens }: NetworkConfig,
  allowMeta: boolean,
) {
  const [tokenSearch, setTokenSearch] = useState('')
  const tokens = useTokens({ chainId })
  const pools = useBasePools({ chainId }, allowMeta)
  const excluded = useMemo(
    () => new Set([ethAddress, zeroAddress, ...createDisabledTokens].map(address => address.toLowerCase())),
    [createDisabledTokens],
  )
  const options = mapQuery(tokens, items =>
    recordEntries(items)
      .filter(([address]) => !excluded.has(address.toLowerCase()))
      .map(([address, token]) => ({ ...token, address, chain }))
      .toSorted((a, b) => (b.volume ?? 0) - (a.volume ?? 0)),
  )
  const search = tokenSearch.trim()
  const matches = useFuzzySearch(options.data ?? [], cleanValue(search), SEARCH_KEYS)
  const tokenAddress =
    isAddress(search, { strict: false }) && !excluded.has(search.toLowerCase()) && !getToken(tokens.data, search)
      ? getAddress(search)
      : undefined
  const metadata = useTokenMetadata({ chainId, tokenAddress })

  return {
    tokenSearch,
    onTokenSearch: setTokenSearch,
    tokenOptions: tokenAddress
      ? mapQuery(metadata, token => [{ ...token, chain }])
      : mapQuery(options, () =>
          matches.filter(token => !token.lp || token.address.toLowerCase() === search.toLowerCase()),
        ),
    lpTokenOptions: mapQuery(options, items => items.filter(token => token.lp)),
    metapoolOptions: allowMeta
      ? mapQuery(pools, items =>
          items
            .filter(item => !excluded.has(item.token.toLowerCase()))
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
