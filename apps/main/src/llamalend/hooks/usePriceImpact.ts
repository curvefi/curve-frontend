import type { MarketToken } from '@/llamalend/llama.utils'
import type { RouteResponse } from '@evm-ui/queries/router-api/types'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { fromWei } from '@evm-ui/utils'
import { assert, maybe } from '@primitives/objects.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { constQ, q, type QueryProp } from '@ui/features/queries/util'
import { decimalMultiply } from '@ui/lib/decimal'
import type { PriceImpact } from '@ui/lib/price-impact.util'
import { calculatePriceImpact } from './useMarketRoutes'

export const usePriceImpact = (
  {
    selectedRoute,
    tokenIn,
    tokenOut,
    chainId,
  }: {
    selectedRoute: QueryProp<RouteResponse | null> | undefined
    tokenIn: MarketToken | undefined
    tokenOut: MarketToken | undefined
    chainId: number
  },
  enabled?: boolean,
): QueryProp<PriceImpact | null> => {
  const inUsdRate = q(useTokenUsdRate({ tokenAddress: tokenIn?.address, chainId }, enabled))
  const outUsdRate = q(useTokenUsdRate({ tokenAddress: tokenOut?.address, chainId }, enabled))

  const tokenInDecimals = tokenIn?.decimals
  const tokenOutDecimals = tokenOut?.decimals

  return combineQueries(
    [selectedRoute ?? constQ(null), inUsdRate, outUsdRate],
    (route, tokenInUsdRate, tokenOutUsdRate) =>
      maybe(route, ({ amountIn, amountOut }) => {
        const inDecimals = assert(tokenInDecimals, 'TokenIn is required to calculate price impact')
        const outDecimals = assert(tokenOutDecimals, 'TokenOut is required to calculate price impact')
        return {
          priceImpact: calculatePriceImpact({
            selectedAmountIn: assert(amountIn[0], 'Route amountIn is required to calculate price impact'),
            selectedAmountOut: assert(amountOut[0], 'Route amountOut is required to calculate price impact'),
            tokenInDecimals: inDecimals,
            tokenOutDecimals: outDecimals,
            tokenInUsdRate: `${tokenInUsdRate}`,
            tokenOutUsdRate: `${tokenOutUsdRate}`,
          }),
          tokenInUsd: decimalMultiply(fromWei(amountIn[0], inDecimals), `${tokenInUsdRate}`),
        }
      }) ?? null,
  )
}
