import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { useConnection } from 'wagmi'
import { usePriceImpact } from '@/llamalend/hooks/usePriceImpact'
import type { MarketToken } from '@/llamalend/llama.utils'
import type { TGas } from '@curvefi/llamalend-api/lib/interfaces'
import { type GetGasCallback, usePinRouteById, useRouterQueries } from '@evm-ui/queries/router-api/query'
import type { RouteQueries, RouteResponse } from '@evm-ui/queries/router-api/types'
import { getBestRoute } from '@evm-ui/queries/router-api/utils'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { fromWei } from '@evm-ui/utils'
import type { ThirdPartyRoutes } from '@evm-ui/widgets/RouteProvider/ThirdPartyRoutesOptIn'
import type { NetworkDef } from '@legacy-ui/utils'
import { Address } from '@primitives/address.utils'
import { toArray } from '@primitives/array.utils'
import { Decimal } from '@primitives/decimal.utils'
import { maybe, recordEntries } from '@primitives/objects.utils'
import { getRouteInteractivity, isExternalRouteProvider, type RouteProvider } from '@primitives/router.utils'
import type { QueryKey } from '@tanstack/react-query'
import { mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { useThirdPartyRoutesConsent } from '@ui/features/storage/useLocalStorage'
import { useShallowData } from '@ui/hooks/useShallowData'
import { decimalMax, decimalMultiply, toWei } from '@ui/lib/decimal'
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
  thirdPartyRoutes: ThirdPartyRoutes
}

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
  const [isThirdPartyEnabled, setThirdPartyEnabled] = useThirdPartyRoutesConsent()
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

  // Disabled providers can retain cached query data after switching release channels, so they are never selected.
  const selectableChosenRouteProvider =
    chosenRouteProvider &&
    getRouteInteractivity(chosenRouteProvider, queries[chosenRouteProvider].enabled, isThirdPartyEnabled) ===
      'selectable' &&
    chosenRouteProvider
  const selectedRoute = useMemo(
    () =>
      selectableChosenRouteProvider
        ? (queries[selectableChosenRouteProvider].data ?? undefined)
        : getBestRoute(
            recordEntries(queries).map(
              ([routeProvider, query]) =>
                getRouteInteractivity(routeProvider, query.enabled, isThirdPartyEnabled) === 'selectable' && query.data,
            ),
          ),
    [selectableChosenRouteProvider, queries, isThirdPartyEnabled],
  )

  usePinRouteById(selectedRoute?.id)
  usePinRouteById(queries.curve.data?.id) // Gas estimation uses the Curve route even when another provider is selected.

  const onChangeEffect = useEffectEvent(onChangeProp)
  useEffect(() => void onChangeEffect(selectedRoute), [selectedRoute])

  const selectedRouteProvider = selectableChosenRouteProvider || selectedRoute?.router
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
      thirdPartyRoutes: {
        isEnabled: isThirdPartyEnabled,
        onChange: (enabled: boolean) => {
          setThirdPartyEnabled(enabled)
          if (!enabled)
            setChosenRouteProvider(routeProvider =>
              routeProvider && isExternalRouteProvider(routeProvider) ? undefined : routeProvider,
            )
        },
      },
      onRefresh,
      tokenOut: { ...tokenOut, usdRate: tokenOutUsdRate },
    })),
    ...(enabled && { priceImpact }),
  }
}
