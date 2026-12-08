import { asAddress, asStellarContract } from '@/stellar/features/connect-wallet/address'
import { usePoolInfo } from '@/stellar/queries/pool/pool-info.query'
import { getPoolPriceQueryOptions, type PoolPriceQuery } from '@/stellar/queries/pool/pool-price.query'
import { usePoolSnapshot } from '@/stellar/queries/pool/pool-snapshot.query'
import type { PoolQuery } from '@/stellar/queries/query-types'
import { getTokenSymbolQueryOptions } from '@/stellar/queries/token/token-symbol.query'
import { useTokenUsdRate } from '@/stellar/queries/token/token-usd-rate.query'
import { getPricesApiBlockchainId } from '@curvefi/prices-api'
import type { V2PoolDetails } from '@curvefi/prices-api/pools'
import type { Decimal } from '@primitives/decimal.utils'
import { useApiLiquidityDensity } from '@ui/features/pools/liquidity-density/hooks/useApiLiquidityDensity'
import { buildLiquidityProfile, evaluateLiquidityCurve } from '@ui/features/pools/liquidity-density/liquidity-density'
import { pairOraclePrice } from '@ui/features/pools/liquidity-density/pool-oracle-price'
import { createStableSwapCurve } from '@ui/features/pools/liquidity-density/stableswap'
import type { LiquidityPair } from '@ui/features/pools/liquidity-density/types'
import { combineQueries, useCombinedQueries } from '@ui/features/queries/combine'
import { useQueries } from '@ui/features/queries/query-hooks'
import { fallbackQ, mapQuery, q, type Query, type QueryData, type QueryProp } from '@ui/features/queries/util'
import { decimal, decimalDiv, decimalMultiply, fromWei } from '@ui/lib/decimal'

type PoolInfo = QueryData<typeof usePoolInfo>

const combine = <T>(results: Query<T>[]) => combineQueries(results, (...values) => values)

const usePoolPrices = (
  { network, pool }: PoolQuery,
  method: PoolPriceQuery['method'],
  info: QueryProp<PoolInfo>,
  rates: QueryProp<Decimal[]>,
  enabled?: boolean,
) => {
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

export const usePoolLiquidityDensity = (
  params: PoolQuery,
  apiPool: QueryProp<V2PoolDetails>,
  pair: LiquidityPair,
  enabled?: boolean,
) => {
  const { network, pool } = params
  const info = q(usePoolInfo(params, enabled))
  const snapshot = q(usePoolSnapshot(params, enabled))
  // Rates bridge raw balances to 18-decimal invariant units, so whole-token rates divide by 10^(36-decimals).
  const rates = mapQuery(info, ({ rates, coin_decimals }) =>
    rates.map((rate, index) => fromWei(rate, 36 - coin_decimals[index])),
  )
  const prices = usePoolPrices(params, 'get_p', info, rates, enabled)
  const oracles = usePoolPrices(params, 'price_oracle', info, rates, enabled)
  const api = useApiLiquidityDensity(
    { blockchainId: getPricesApiBlockchainId(network), poolAddress: asAddress(pool), pool: apiPool, pair },
    enabled,
  )
  const profile = useCombinedQueries(
    [snapshot, rates, mapQuery(prices, prices => pairOraclePrice(prices, pair))],
    ({ active_balances, A }, rates, referencePrice) =>
      buildLiquidityProfile(
        evaluateLiquidityCurve(
          { curve: createStableSwapCurve(active_balances, rates, +A), family: 'stableswap' },
          pair,
          referencePrice,
        ),
        pair,
      ),
  )
  const symbols = useQueries({
    queries: info.data?.coins.map(token => getTokenSymbolQueryOptions({ network, token }, enabled)) ?? [],
    combine,
  })
  const [inputCoin, outputCoin] = pair

  return {
    coins: fallbackQ(
      combineQueries([info, symbols], (_, symbols) => symbols),
      mapQuery(apiPool, pool => pool.coins.map(coin => coin.symbol)),
    ),
    profile: fallbackQ(profile, api.profile),
    oraclePrice: fallbackQ(
      mapQuery(oracles, prices => pairOraclePrice(prices, pair)),
      api.oraclePrice,
    ),
    inputTokenUsdPrice: q(
      useTokenUsdRate(
        {
          network,
          token: fallbackQ(
            mapQuery(info, info => info.coins[inputCoin]),
            mapQuery(apiPool, pool => asStellarContract(pool.coins[inputCoin]?.address)),
          ),
        },
        enabled,
      ),
    ),
    outputTokenUsdPrice: q(
      useTokenUsdRate(
        {
          network,
          token: fallbackQ(
            mapQuery(info, info => info.coins[outputCoin]),
            mapQuery(apiPool, pool => asStellarContract(pool.coins[outputCoin]?.address)),
          ),
        },
        enabled,
      ),
    ),
  }
}
