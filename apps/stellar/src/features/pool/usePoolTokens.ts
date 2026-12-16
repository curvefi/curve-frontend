import { useMemo } from 'react'
import { asAddress, type StellarContract } from '@/stellar/features/connect-wallet/address'
import type { NetworkParams, UserParams } from '@/stellar/queries/query-types'
import { getTokenBalanceQueryOptions } from '@/stellar/queries/token/token-balance.query'
import { getTokenDecimalsQueryOptions } from '@/stellar/queries/token/token-decimals.query'
import { getTokenSymbolQueryOptions } from '@/stellar/queries/token/token-symbol.query'
import { useTokenUsdRates } from '@/stellar/queries/token/token-usd-rate.query'
import { zip } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import type { PoolToken } from '@ui/features/pool-forms/PoolTokenInput'
import { combineQueries } from '@ui/features/queries/combine'
import { useQueries } from '@ui/features/queries/query-hooks'
import { mapQuery, q, toQuery, type Query, type QueryOrValue, type QueryProp } from '@ui/features/queries/util'

const combine = <T>(results: Query<T>[]): QueryProp<T>[] => results.map(q)
const EMPTY: never[] = []

/**
 * Keeps metadata and balance query states independent for each token, in pool order.
 */
export function usePoolTokens({
  network,
  account,
  tokenAddresses,
}: NetworkParams & UserParams & { tokenAddresses: QueryOrValue<StellarContract[] | undefined> }) {
  const addressQuery = toQuery(tokenAddresses)
  const tokenData = addressQuery.data
  const addresses = tokenData ?? EMPTY // useQueries doesn't accept undefined
  const decimals = useQueries({
    queries: addresses.map(token => getTokenDecimalsQueryOptions({ network, token })),
    combine,
  })
  const symbols = useQueries({
    queries: addresses.map(token => getTokenSymbolQueryOptions({ network, token })),
    combine,
  })

  const prices = useTokenUsdRates({ network, tokenAddresses: addresses })
  const balances = useQueries({
    queries: zip(addresses, decimals).map(([token, decimals]) =>
      getTokenBalanceQueryOptions({ network, token, account, decimals: decimals.data }),
    ),
    // propagate each decimal loading state to the balances
    combine: (balances: Query<Decimal>[]) => zip(balances, decimals).map(qs => combineQueries(qs, balance => balance)),
  })
  const tokens = useMemo(
    () =>
      zip(addresses, symbols, balances).map(([address, symbol, balance]): QueryProp<PoolToken> =>
        mapQuery(symbol, symbol => ({
          blockchainId: network ?? undefined,
          address: asAddress(address),
          symbol,
          balance,
          usdRate: prices[address]?.data,
        })),
      ),
    [addresses, symbols, balances, prices, network],
  )

  const decimalsData = useMemo(() => decimals.map(q => q.data), [decimals])
  // Form validation expects one query per computed field, gather all decimals together and depend on the address query.
  const poolDecimals = combineQueries([addressQuery, ...decimals], (_, ...values) => values)
  return { poolDecimals, ...(tokenData && { tokens, symbols, decimals, decimalsData, maxAmounts: balances }) }
}
