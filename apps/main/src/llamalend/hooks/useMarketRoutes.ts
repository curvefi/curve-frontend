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
import { THIRD_PARTY_ROUTES_DISCLAIMER_VERSION } from '@evm-ui/widgets/RouteProvider/third-party-routes.disclaimer'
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
  selectedRouter: RouteProvider | undefined
  onChange: (option: RouteProvider | undefined) => void
  onRefresh: () => Promise<unknown>
  tokenOut: Partial<{ symbol: string | undefined; address: Address; decimals: number }> & { usdRate: QueryProp<number> }
  networks: Record<number, NetworkDef>
  chainId: number
  providers: readonly RouteProvider[]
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
  providers,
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
  providers: readonly RouteProvider[] | undefined
  onChange: (option: RouteResponse | undefined) => Promise<void>
}): { routes: MarketRoutes | undefined; priceImpact?: QueryProp<PriceImpact | Decimal | null> } {
  const [chosenRouter, setChosenRouter] = useState<RouteProvider | undefined>(undefined) // keep the preferred router while mounted
  const [isThirdPartyEnabled, setThirdPartyEnabled] = useThirdPartyRoutesConsent(THIRD_PARTY_ROUTES_DISCLAIMER_VERSION)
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

  const routesEnabled = !!slippage && !!providers?.length && !!marketAddress.data && enabled // enforce slippage & blacklist, not required at API level
  const { queries: routeQueries, onRefresh } = useRouterQueries<TData, GasQueryKey>(
    params,
    getRouteGasOptions,
    providers,
    routesEnabled,
  )
  const queries = useShallowData(routeQueries)

  // Disabled providers can retain cached query data after switching release channels, so they are never selected.
  const selectableChosenRouter =
    chosenRouter &&
    getRouteInteractivity(chosenRouter, queries[chosenRouter].enabled, isThirdPartyEnabled) === 'selectable' &&
    chosenRouter
  const selectedRoute = useMemo(
    () =>
      selectableChosenRouter
        ? (queries[selectableChosenRouter].data ?? undefined)
        : getBestRoute(
            recordEntries(queries).map(
              ([router, query]) =>
                getRouteInteractivity(router, query.enabled, isThirdPartyEnabled) === 'selectable' && query.data,
            ),
          ),
    [selectableChosenRouter, queries, isThirdPartyEnabled],
  )

  usePinRouteById(selectedRoute?.id)

  const onChangeEffect = useEffectEvent(onChangeProp)
  useEffect(() => void onChangeEffect(selectedRoute), [selectedRoute])

  const selectedRouter = selectableChosenRouter || selectedRoute?.router
  const priceImpact = usePriceImpact({ selectedRoute, tokenIn, tokenOut, chainId }, routesEnabled)
  const tokenOutUsdRate = q(useTokenUsdRate({ tokenAddress: tokenOut?.address, chainId }, enabled))

  return {
    routes: maybe(providers, providers => ({
      networks,
      chainId,
      providers,
      queries,
      enabled: routesEnabled,
      selectedRoute,
      selectedRouter,
      onChange: setChosenRouter,
      thirdPartyRoutes: {
        isEnabled: isThirdPartyEnabled,
        onChange: (enabled: boolean) => {
          setThirdPartyEnabled(enabled)
          if (!enabled) setChosenRouter(router => (router && isExternalRouteProvider(router) ? undefined : router))
        },
      },
      onRefresh,
      tokenOut: { ...tokenOut, usdRate: tokenOutUsdRate },
    })),
    ...(enabled && { priceImpact }),
  }
}
