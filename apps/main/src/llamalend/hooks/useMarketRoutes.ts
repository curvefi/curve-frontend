import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { useConnection } from 'wagmi'
import { usePriceImpact } from '@/llamalend/hooks/usePriceImpact'
import type { MarketToken } from '@/llamalend/llama.utils'
import type { TGas } from '@curvefi/llamalend-api/lib/interfaces'
import { type GetGasCallback, usePinRouteById, useRouterQueries } from '@evm-ui/queries/router-api/query'
import type { RouteQueries, RouteResponse } from '@evm-ui/queries/router-api/types'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { fromWei } from '@evm-ui/utils'
import type { NetworkDef } from '@legacy-ui/utils'
import { Address } from '@primitives/address.utils'
import { toArray } from '@primitives/array.utils'
import { Decimal } from '@primitives/decimal.utils'
import { maybe, notFalsy, recordValues } from '@primitives/objects.utils'
import { type RouteProvider, type RouterRouteResponse } from '@primitives/router.utils'
import type { QueryKey } from '@tanstack/react-query'
import { mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { useShallowData } from '@ui/hooks/useShallowData'
import { decimalCompare, decimalMax, decimalMultiply, toWei } from '@ui/lib/decimal'
import { calculatePriceImpact as calculateValuePriceImpact, type PriceImpact } from '@ui/lib/price-impact.util'

export type MarketRoutes = {
  queries: RouteQueries
  enabled: boolean
  selectedRoute: RouteResponse | undefined
  selectedRouteProvider: RouteProvider | undefined
  onChange: (option: RouteProvider | undefined) => void
  onRefresh: () => Promise<unknown>
  tokenOut: Partial<{ symbol: string | undefined; address: Address; decimals: number }> & { usdRate: QueryProp<number> }
  networks: Record<number, NetworkDef>
  chainId: number
  routeProviders: readonly RouteProvider[]
}

const sortRoutes = (a: RouterRouteResponse, b: RouterRouteResponse) =>
  decimalCompare(decimalMax(...b.amountOut) ?? '0', decimalMax(...a.amountOut) ?? '0') ||
  (a.priceImpact ?? 100) - (b.priceImpact ?? 100)

export const calculatePriceImpact = ({
  selectedAmountIn,
  selectedAmountOut,
  tokenInDecimals,
  tokenOutDecimals,
  tokenInUsdRate,
  tokenOutUsdRate,
}: {
  selectedAmountIn: Decimal
  selectedAmountOut: Decimal
  tokenInDecimals: number
  tokenOutDecimals: number
  tokenInUsdRate: Decimal
  tokenOutUsdRate: Decimal
}) => {
  const amountInUsd = decimalMultiply(fromWei(selectedAmountIn, tokenInDecimals), tokenInUsdRate)
  const amountOutUsd = decimalMultiply(fromWei(selectedAmountOut, tokenOutDecimals), tokenOutUsdRate)
  return maybe(calculateValuePriceImpact(amountOutUsd, amountInUsd), impact => decimalMax('0', impact))
}

/**
 * Queries and converts the routes for leveraging on llamalend markets.
 */
export function useMarketRoutes<TData extends TGas | null, GasQueryKey extends QueryKey>({
  chainId,
  marketAddress,
  controllerAddress,
  tokenIn,
  tokenOut,
  amountIn,
  slippage,
  enabled,
  onChange: onChangeProp,
  networks,
  getRouteGasOptions,
  zapAddress,
  routeProviders,
}: {
  chainId: number
  marketAddress: QueryProp<Address>
  controllerAddress: Address | undefined
  tokenIn: MarketToken | undefined
  tokenOut: MarketToken | undefined
  amountIn: Decimal | undefined
  slippage: Decimal | undefined
  enabled: boolean
  networks: Record<number, NetworkDef>
  getRouteGasOptions: GetGasCallback<TData, GasQueryKey>
  zapAddress: Address | undefined
  routeProviders: readonly RouteProvider[] | undefined
  onChange: (option: RouteResponse | undefined) => Promise<void>
}): { routes: MarketRoutes | undefined; priceImpact?: QueryProp<PriceImpact | Decimal | null> } {
  const [chosenRouteProvider, setChosenRouteProvider] = useState<RouteProvider | undefined>(undefined) // keep the preferred route provider while mounted
  const { address: userAddress } = useConnection()

  const params = {
    chainId,
    tokenIn: tokenIn?.address,
    tokenOut: tokenOut?.address,
    amountIn: amountIn && tokenIn && toWei(amountIn, tokenIn.decimals),
    blacklist: mapQuery(marketAddress, toArray),
    controllerAddress,
    userAddress,
    zapAddress,
    slippage,
  }

  const routesEnabled = !!slippage && !!routeProviders?.length && !!marketAddress.data && enabled // enforce slippage & blacklist, not required at API level
  const { queries: routeQueries, onRefresh } = useRouterQueries<TData, GasQueryKey>(
    params,
    getRouteGasOptions,
    routeProviders,
    routesEnabled,
  )
  const queries = useShallowData(routeQueries)

  // Disabled providers can retain cached query data after switching release channels, so exclude them from selection.
  const selectedRoute = useMemo(
    () =>
      chosenRouteProvider && queries[chosenRouteProvider].enabled
        ? (queries[chosenRouteProvider].data ?? undefined)
        : notFalsy(
            ...recordValues(queries)
              .filter(q => q.enabled)
              .map(q => q.data),
          )
            // eslint-disable-next-line local/no-mutable-array-methods -- Existing violation before creating this rule.
            .sort(sortRoutes)[0],
    [chosenRouteProvider, queries],
  )

  usePinRouteById(selectedRoute?.id)

  const onChangeEffect = useEffectEvent(onChangeProp)
  useEffect(() => void onChangeEffect(selectedRoute), [selectedRoute])

  const selectedRouteProvider =
    chosenRouteProvider && queries[chosenRouteProvider].enabled ? chosenRouteProvider : selectedRoute?.router
  const priceImpact = usePriceImpact({ selectedRoute, tokenIn, tokenOut, chainId }, routesEnabled)
  const tokenOutUsdRate = q(useTokenUsdRate({ tokenAddress: tokenOut?.address, chainId }, enabled))

  return {
    routes: maybe(routeProviders, routeProviders => ({
      networks,
      chainId,
      routeProviders,
      queries,
      enabled: routesEnabled,
      selectedRoute,
      selectedRouteProvider,
      onChange: setChosenRouteProvider,
      onRefresh,
      tokenOut: { ...tokenOut, usdRate: tokenOutUsdRate },
    })),
    ...(enabled && { priceImpact }),
  }
}
