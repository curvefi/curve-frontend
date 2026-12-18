import type { FastifyRequest } from 'fastify'
import lodash from 'lodash'
import memoize from 'memoizee'
import { getSanctionedAddresses } from '@curvefi/prices-api/general'
import type { Address } from '@primitives/address.utils'
import { handleTimeout } from '@primitives/promise.utils'
import { type RouterRouteResponse } from '@primitives/router.utils'
import { buildCurveRouteResponse } from '../curve-router/curve-router'
import { buildCurveSolverRouteResponse } from '../curve-solver-router/curve-solver-router'
import { buildEnsoRouteResponse } from '../enso-router/enso-router'
import {
  decimalCompare,
  decimalMax,
  HttpError,
  ROUTE_TIMEOUT,
  SANCTIONS_REFRESH_INTERVAL,
  SANCTIONS_TIMEOUT,
} from '../router.utils'
import { buildZeroExRouteResponse } from '../zeroex-router/zeroex-router'
import { type RoutesQuery } from './routes.schemas'

// eslint-disable-next-line @typescript-eslint/unbound-method
const { partition } = lodash // bundler crashes when using new-style imports

const getSanctionsList = memoize(
  async () =>
    new Set((await getSanctionedAddresses({ timeout: SANCTIONS_TIMEOUT })).map(address => address.toLowerCase())),
  { promise: true, maxAge: SANCTIONS_REFRESH_INTERVAL },
)

/** Checks if the given address is sanctioned. Failed responses are ignored, but not cached. */
const isSanctioned = async (address: Address) =>
  (await getSanctionsList().catch(e => console.warn('Failed to fetch sanctions list', e)))?.has(address.toLowerCase())

const routers = {
  curve: buildCurveRouteResponse,
  enso: buildEnsoRouteResponse,
  '0x': buildZeroExRouteResponse,
  'curve-solver': buildCurveSolverRouteResponse,
}

const sortRoutes = (a: RouterRouteResponse, b: RouterRouteResponse) =>
  decimalCompare(decimalMax(...b.amountOut) ?? '0', decimalMax(...a.amountOut) ?? '0') ||
  (a.priceImpact ?? 100) - (b.priceImpact ?? 100)

/**
 * Handles the routes request. Returns the best routes for the given parameters.
 */
export const getRoutes = async (request: FastifyRequest<{ Querystring: RoutesQuery }>) => {
  const query = request.query
  const { router = ['curve'], userAddress } = query

  if (userAddress && (await isSanctioned(userAddress))) {
    throw new HttpError(403, 'The wallet address is sanctioned.')
  }

  const results = await Promise.allSettled(
    router.map(router =>
      handleTimeout(
        routers[router](query, request.log),
        ROUTE_TIMEOUT,
        `Route calculation for provider ${router} timed out`,
      ),
    ),
  )
  const [successes, failures] = partition(
    results,
    (res): res is PromiseFulfilledResult<RouterRouteResponse[]> => res.status === 'fulfilled',
  )

  failures.forEach(res => request.log.error({ message: 'route calculation failed', error: res.reason }))
  if (!successes.length) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- Existing violation before enabling this rule.
    const reasons = failures.map(f => f.reason)
    if (reasons.length === 1) throw reasons[0]
    throw new Error(`Failed to calculate route for ${router.join(', ')}: ${reasons.join('; ')}`)
  }

  // eslint-disable-next-line local/no-mutable-array-methods -- Existing violation before creating this rule.
  const result = successes.flatMap(p => p.value).sort(sortRoutes)
  request.log.info({ message: 'route calculated', query, result })
  return result
}
