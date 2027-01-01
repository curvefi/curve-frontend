import { useCallback, useMemo } from 'react'
import { test } from 'vest'
import type { TGas } from '@curvefi/llamalend-api/lib/interfaces'
import { toArray } from '@primitives/array.utils'
import { fetchJson } from '@primitives/fetch.utils'
import { assert, maybe, notFalsy, pick } from '@primitives/objects.utils'
import { type RouteProvider, RouteProviders, type RouterRouteResponse } from '@primitives/router.utils'
import { type QueryKey } from '@tanstack/react-query'
import { NoRetryError, queryFactory } from '@ui/features/queries/factory'
import { useQuery, type QueryOptions } from '@ui/features/queries/query-hooks'
import { type FieldsOrQueries, q, toValue, useMappedQuery } from '@ui/features/queries/util'
import { decimal } from '@ui/lib/decimal'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'
import type { RouteQueries, RouteQuery, RouteResponse, RoutesParams, RoutesQuery } from './types'
import { createHash } from './utils'
import { routerApiValidation } from './validation'

type RouteByIdQuery = { routeId: string }
type RouteByIdParams = FieldsOf<RouteByIdQuery>
type RouterParams = Omit<RoutesParams, 'router' | 'blacklist'> & Pick<FieldsOrQueries<RoutesParams>, 'blacklist'>

const {
  getQueryData: getRouteQueryData,
  setQueryData: setRouteQueryData,
  useQuery: useRouteByIdQuery,
} = queryFactory({
  queryKey: ({ routeId }: RouteByIdParams) => ({ name: 'routerApi.routes', routeId }) as const,
  // eslint-disable-next-line @typescript-eslint/require-await -- Existing violation before enabling this rule.
  queryFn: async (_params: RouteByIdQuery): Promise<RouteResponse> => {
    throw new NoRetryError('router route-by-id cache is write-through only')
  },
  validationSuite: createValidationSuite(({ routeId }: RouteByIdQuery) => {
    test('routeId', 'Route ID is required', () => {
      enforce(routeId).isString().isNotEmpty()
    })
  }),
  disableLog: true,
  category: 'global.routerApi',
})

/**
 * Keeps a displayed route's route-by-id cache entry active, so it is not garbage collected while its id is shown.
 * The route-by-id query is write-through only, so this hook must never enable fetching.
 * A disabled useQuery still creates/subscribes an observer for that queryKey; it just does not auto-fetch.
 */
const usePinRouteById = (routeId: string | undefined) => useRouteByIdQuery({ routeId }, false)

/** Route ids are `${router}:${hash}`, so the provider can be read without the route-by-id cache. */
export const getRouteIdProvider = (routeId: string): RouteProvider =>
  assert(
    RouteProviders.find(router => routeId.startsWith(`${router}:`)),
    `Route id ${routeId} has no known provider`,
  )

/**
 * Returns a previously fetched router route from a local query-cache entry keyed by `routeId`.
 *
 * Why this exists:
 * - LlamaLend zapV2 queries keep query keys stable by storing only `routeId` (not full calldata/route payload).
 * - React Query indexes by query key, not by item IDs inside a `RouteResponse[]`, so route lookup by ID needs
 *   its own cache entry.
 * - We populate this cache as a write-through side effect when `useRouterApi` fetches routes.
 *
 * This is intentionally a pure cache read (no fetch fallback) and throws when the route is missing because zapV2
 * call sites must only parse routes that were already selected/fetched by the form.
 */
export const getRouteById = (routeId: string | undefined) =>
  assert(
    getRouteQueryData({
      routeId: assert(routeId, 'No route for zapv2, please validate the arguments before calling this query.'),
    }),
    'routeId is required for zapV2',
  )

const { useQuery: useRouterApi, fetchQuery: fetchApiRoutes } = queryFactory({
  queryKey: ({
    chainId,
    tokenIn,
    tokenOut,
    amountIn,
    amountOut,
    blacklist,
    router,
    userAddress,
    zapAddress,
    controllerAddress,
    slippage,
  }: RoutesParams) =>
    ({
      name: 'routerApi.routes',
      chainId,
      tokenIn,
      tokenOut,
      amountIn,
      amountOut,
      blacklist,
      router,
      userAddress,
      zapAddress,
      controllerAddress,
      slippage,
    }) as const,
  queryFn: async (
    {
      chainId,
      tokenIn,
      tokenOut,
      amountIn,
      amountOut,
      blacklist,
      router,
      userAddress,
      zapAddress,
      controllerAddress,
      slippage,
    }: RoutesQuery,
    options,
  ): Promise<RouteResponse[]> => {
    const query = new URLSearchParams(
      notFalsy(
        ['chainId', `${chainId}`],
        ['tokenIn', tokenIn],
        ['tokenOut', tokenOut],
        amountIn && ['amountIn', `${amountIn}`],
        amountOut && ['amountOut', `${amountOut}`],
        userAddress && ['userAddress', userAddress],
        zapAddress && ['zapAddress', zapAddress],
        controllerAddress && ['controllerAddress', controllerAddress],
        slippage && ['slippage', `${slippage}`],
      ),
    )

    toArray(blacklist).forEach(address => query.append('blacklist', address))
    toArray(router).forEach(router => query.append('router', router))
    const routes = await fetchJson<RouterRouteResponse[]>(`/api/router/v1/routes?${query}`, options)
    return await Promise.all(
      routes.map(async response => {
        const { amountOut, tx, router } = response
        const id = `${router}:${await createHash([
          chainId,
          tokenIn,
          tokenOut,
          amountIn,
          toArray(blacklist),
          slippage,
          userAddress,
          zapAddress,
          controllerAddress,
          amountOut,
          tx?.data,
        ])}`
        const route = { ...response, id }
        setRouteQueryData({ routeId: id }, route)
        return route
      }),
    )
  },
  validationSuite: routerApiValidation,
  category: 'global.routerApi',
})

function useRouterQuery(params: RouterParams, router: RouteProvider, enabled?: boolean): RouteQuery {
  const { data, isLoading, error, isFetching, isEnabled } = useRouterApi({ ...params, router }, enabled)
  const route = maybe(data, ([route]) => route) ?? null
  usePinRouteById(route?.id)
  return useMemo(
    () => ({ ...q({ isLoading, data: route, error }), isFetching, enabled: isEnabled }),
    [isLoading, route, error, isFetching, isEnabled],
  )
}

export type GetGasCallback<TData extends TGas | null = TGas, TKey extends QueryKey = QueryKey> = (
  routeId: string | undefined,
) => QueryOptions<TData, Error, TData, TKey>

/** manually add gas cost result to curve route via llamalend.js */
function useCurveRouterQuery<TData extends TGas | null, TKey extends QueryKey>(
  params: RouterParams,
  getRouteGasOptions: GetGasCallback<TData, TKey>,
  enabled: boolean | undefined,
) {
  const curveRoutes = useRouterQuery(params, 'curve', enabled)
  const gasOptions = getRouteGasOptions(curveRoutes.data?.id)
  const { data: gas } = useQuery({
    ...gasOptions,
    enabled: gasOptions.enabled !== false && !!curveRoutes.data && enabled,
  })
  return {
    ...pick(curveRoutes, 'isFetching', 'enabled'),
    ...useMappedQuery(
      curveRoutes,
      useCallback(
        (data: RouteResponse | null) =>
          gas && data ? { ...data, gas: decimal(toArray(gas)[0]) ?? null } : (data ?? null),
        [gas],
      ),
    ),
  }
}

/**
 * Calls the route providers in parallel, returning the first route of each.
 */
export const useRouterQueries = <TData extends TGas | null, TKey extends QueryKey>(
  params: RouterParams,
  getRouteGasOptions: GetGasCallback<TData, TKey>,
  providers: readonly RouteProvider[] | undefined,
  enabled?: boolean,
): { queries: RouteQueries; onRefresh: () => Promise<RouteResponse[][]> } => ({
  queries: {
    curve: useCurveRouterQuery(params, getRouteGasOptions, !!providers?.includes('curve') && enabled),
    'curve-solver': useRouterQuery(params, 'curve-solver', !!providers?.includes('curve-solver') && enabled),
    enso: useRouterQuery(params, 'enso', !!providers?.includes('enso') && !!params.zapAddress && enabled),
    '0x': useRouterQuery(params, '0x', !!providers?.includes('0x') && !!params.zapAddress && enabled),
  },
  onRefresh: useCallback(
    () =>
      Promise.all(
        (providers ?? []).map(router => fetchApiRoutes({ ...params, blacklist: toValue(params.blacklist), router })),
      ),
    [providers, params],
  ),
})

export { useRouterApi, fetchApiRoutes, getRouteQueryData }
