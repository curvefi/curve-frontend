import { usePoolContext } from '@/dex/features/pool-context'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import { getPricesApiBlockchainId } from '@curvefi/prices-api'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import type { Decimal } from '@primitives/decimal.utils'
import { useApiLiquidityDensity } from '@ui/features/pools/liquidity-density/hooks/useApiLiquidityDensity'
import { liquidityProbeAmount, processConnectedLiquidity } from '@ui/features/pools/liquidity-density/liquidity-density'
import { pairOraclePrice } from '@ui/features/pools/liquidity-density/pool-oracle-price'
import type { LiquidityPair } from '@ui/features/pools/liquidity-density/types'
import { combineQueries, useCombinedQueries } from '@ui/features/queries/combine'
import { fallbackQ, mapQuery, q } from '@ui/features/queries/util'
import { usePoolAmplification } from '../queries/pool-amplification.query'
import { usePoolInvariant } from '../queries/pool-invariant.query'
import { usePoolLiquidityQuote } from '../queries/pool-liquidity-quote.query'
import { usePoolStoredRates } from '../queries/pool-stored-rates.query'
import { usePoolWrappedBalances } from '../queries/pool-wrapped-balances.query'

/** Data and calculations only. Pair indices refer to the pool's wrapped coins, including metapool LP tokens. */
export const usePoolLiquidityDensity = ([inputCoin, outputCoin]: LiquidityPair, enabled?: boolean) => {
  const { chainId, blockchainId, poolAddress, pool, apiPool } = usePoolContext()
  const params = { chainId, blockchainId: getPricesApiBlockchainId(blockchainId), poolAddress }
  const api = useApiLiquidityDensity({ ...params, pool: apiPool, pair: [inputCoin, outputCoin] }, enabled)
  const balances = usePoolWrappedBalances(params, enabled)
  const parameters = usePoolParameters(params, enabled)
  const storedRates = usePoolStoredRates({ ...params, isWrapped: true }, enabled)
  const invariant = usePoolInvariant(params, enabled)
  const amplification = usePoolAmplification(params, enabled)
  const inputAmount = combineQueries([pool, balances], (pool, balances) =>
    liquidityProbeAmount(pool, balances, inputCoin),
  )
  const quote = usePoolLiquidityQuote({ ...params, inputCoin, outputCoin, inputAmount }, enabled)

  const onchainProfile = useCombinedQueries(
    [pool, balances, parameters, storedRates, invariant, amplification, api.metadata, quote, inputAmount],
    (...results) => processConnectedLiquidity(...results, [inputCoin, outputCoin]),
  )

  return {
    profile: fallbackQ(onchainProfile, api.profile),
    oraclePrice: fallbackQ(
      mapQuery(parameters, ({ priceOracle }) =>
        pairOraclePrice(priceOracle as Decimal[] | undefined, [inputCoin, outputCoin]),
      ),
      api.oraclePrice,
    ),
    inputTokenUsdPrice: q(
      useTokenUsdRate(
        {
          ...params,
          tokenAddress: fallbackQ(
            mapQuery(pool, pool => pool.wrappedCoinAddresses[inputCoin]),
            mapQuery(apiPool, pool => pool.coins[inputCoin]?.address),
          ),
        },
        enabled,
      ),
    ),
    outputTokenUsdPrice: q(
      useTokenUsdRate(
        {
          ...params,
          tokenAddress: fallbackQ(
            mapQuery(pool, pool => pool.wrappedCoinAddresses[outputCoin]),
            mapQuery(apiPool, pool => pool.coins[outputCoin]?.address),
          ),
        },
        enabled,
      ),
    ),
  }
}
