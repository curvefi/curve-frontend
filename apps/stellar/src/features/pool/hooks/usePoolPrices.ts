import type { usePoolInfo } from '@/stellar/queries/pool/pool-info.query'
import { getPoolPriceQueryOptions, type PoolPriceQuery } from '@/stellar/queries/pool/pool-price.query'
import type { PoolQuery } from '@/stellar/queries/query-types'
import { combineQueries } from '@ui/features/queries/combine'
import { useQueries } from '@ui/features/queries/query-hooks'
import { mapQuery, type Query, type QueryData, type QueryProp } from '@ui/features/queries/util'
import { decimal, decimalDiv, decimalMultiply, fromWei } from '@ui/lib/decimal'

type PoolInfo = QueryData<typeof usePoolInfo>

const combine = <T>(results: Query<T>[]) => combineQueries(results, (...values) => values)

// Rates bridge raw balances to 18-decimal invariant units, so whole-token rates divide by 10^(36-decimals).
export const getPoolWholeTokenRates = ({ rates, coin_decimals }: PoolInfo) =>
  rates.map((rate, index) => fromWei(rate, 36 - coin_decimals[index]))

export const usePoolPrices = (
  { network, pool }: PoolQuery,
  method: PoolPriceQuery['method'],
  info: QueryProp<PoolInfo>,
  enabled?: boolean,
) => {
  const rates = mapQuery(info, getPoolWholeTokenRates)
  const prices = useQueries({
    queries:
      info.data?.coins
        .slice(1)
        .map((_, index) => getPoolPriceQueryOptions({ network, pool, method, index }, enabled)) ?? [],
    combine,
  })
  return combineQueries([info, rates, prices], ({ scales }, rates, prices) =>
    // Contract prices are in invariant coordinates; convert to whole-token prices against coin 0.
    prices.map(
      (price, index) =>
        +decimalDiv(
          decimalMultiply(decimal(price)!, rates[index + 1]),
          decimalMultiply(decimal(scales.precision)!, rates[0]),
        ),
    ),
  )
}
