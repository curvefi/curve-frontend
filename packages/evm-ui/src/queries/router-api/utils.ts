import { formatUnits } from 'ethers'
import type { GetExpectedFn } from '@curvefi/llamalend-api/lib/interfaces'
import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import type { MintMarketTemplate } from '@curvefi/llamalend-api/lib/mintMarkets'
import type { Address } from '@primitives/address.utils'
import { toArray } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { type Falsy, type Nullish, assert, notFalsy } from '@primitives/objects.utils'
import type { RouteProvider, RouterRouteResponse } from '@primitives/router.utils'
import { decimalCompare, decimalMax, decimalMinus, decimalPercent } from '@ui/lib/decimal'
import { fetchApiRoutes, getRouteById } from './query'
import type { RouteMeta, RouteMutationMeta, RoutesQuery } from './types'

/**
 * The single place that defines which route is better: the highest amountOut, then the lowest price impact.
 * Sorts best-first, so it can be used as an `Array.sort` comparator.
 */
export const compareRoutes = (a: RouterRouteResponse, b: RouterRouteResponse) =>
  decimalCompare(decimalMax(...b.amountOut) ?? '0', decimalMax(...a.amountOut) ?? '0') ||
  (a.priceImpact ?? 100) - (b.priceImpact ?? 100)

export const isBetterRoute = (route: RouterRouteResponse, than: RouterRouteResponse) => compareRoutes(route, than) < 0

/** The difference of an output amount relative to a reference one, as a percentage. Negative when it is lower. */
export const getRelativeDifference = (amountOut: Decimal, reference: Decimal) =>
  decimalPercent(decimalMinus(amountOut, reference), reference)

/** The best of the given routes, skipping the missing ones. */
export const getBestRoute = <T extends RouterRouteResponse>(routes: readonly (T | Falsy)[]) =>
  notFalsy(...routes).reduce<T | undefined>(
    (best, route) => (!best || isBetterRoute(route, best) ? route : best),
    undefined,
  )

/**
 * Maximum router calldata accepted by ZapV2. Larger payloads exceed its fixed 9,600-byte buffer and deterministically
 * revert. LlamaLend.js also adds roughly 200 bytes of metadata, leaving 9,400 bytes safely available to routers.
 */
const MAX_ZAP_V2_ROUTER_CALLDATA_BYTES = 9_400

/**
 * Checks the ZapV2 router calldata limit. Hex calldata starts with `0x` and uses two hex characters per byte, so the
 * prefix is removed before dividing the remaining character count by two.
 */
export const isZapV2RouterCalldataTooLarge = (calldata: string | undefined) =>
  !!calldata && (calldata.length - 2) / 2 > MAX_ZAP_V2_ROUTER_CALLDATA_BYTES

/**
 * Converts a cached router route into the minimal zapV2 payload expected by llamalend.js.
 */
export const parseRoute = (routeId: string | undefined): RouteMeta => {
  const route = getRouteById(routeId)
  const {
    tx,
    amountOut: [outAmount],
    priceImpact,
  } = route
  const { to, data } = assert(tx, `No transaction information for route ${routeId}`)
  /* Enso returns no price impact when it has no usd price, the library will be updated to accept null */
  const quote = { outAmount, priceImpact: priceImpact! }
  return { router: to, calldata: data, quote }
}

/** Ensures a cached route still belongs to the provider policy resolved by the calling feature. */
export const assertRouteProvider = (routeId: string | undefined, providers: readonly RouteProvider[] | undefined) => {
  const route = getRouteById(routeId)
  assert(providers?.includes(route.router), `Route provider ${route.router} is not enabled`)
  return route
}

/**
 * Like parseRoute, but also computes minRecv from outAmount and slippage.
 * minRecv = outAmount * (100 - slippage) / 100
 */
export const parseMutationRoute = (
  market: MintMarketTemplate | LendMarketTemplate,
  { routeId, slippage, isRepay }: { routeId: string | undefined; slippage: Decimal; isRepay: boolean },
): RouteMutationMeta => {
  const route = parseRoute(routeId)
  const zapV2 = assert(market.leverageZapV2, `Invalid market template ${market.id}`)
  const decimals = market.coinDecimals[isRepay ? 0 : 1] // outCoin is borrow for repay, collateral otherwise
  const expected = formatUnits(BigInt(route.quote.outAmount), decimals)
  return { ...route, minRecv: zapV2.calcMinRecv(expected, Number(slippage)) }
}

/**
 * This function can be used as a callback for curve-js calldata methods or llamalend.js leverageZapV2 methods.
 */
export const getExpectedFn =
  ({
    chainId,
    router,
    userAddress,
    zapAddress,
    controllerAddress,
    slippage,
  }: Pick<RoutesQuery, 'chainId' | 'slippage' | 'userAddress' | 'zapAddress'> & {
    router: RoutesQuery['router']
    controllerAddress: Address
  }): GetExpectedFn =>
  async (tokenIn, tokenOut, amountIn, blacklist) => {
    const providers = toArray(router)
    assert(providers.length, 'No route providers enabled')
    // Query every enabled provider before applying preference
    const routes = await fetchApiRoutes({
      chainId,
      tokenIn: tokenIn as Address,
      tokenOut: tokenOut as Address,
      amountIn: `${amountIn}` as Decimal,
      blacklist: toArray(blacklist as Address | readonly Address[]),
      router: providers,
      slippage,
      userAddress,
      zapAddress,
      controllerAddress,
    })
    if (!routes.length) return null
    return parseRoute(routes[0].id).quote // router api is expected to return a single entry, add sorting if needed
  }

export const createHash = async (
  input: (number | string | Nullish | readonly number[] | readonly string[])[],
  algorithm = 'SHA-256',
): Promise<string> =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        algorithm,
        new TextEncoder().encode(input.map(v => toArray<number | string>(v).join(',')).join('-')),
      ),
    ),
  )
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
