import { PUBLIC_CACHE_CONTROL } from '@api-server/routes.constants'
import { createApiServer } from '@api-server/server'
import { getPoolAddresses } from './pools/addresses'
import { AddressesOpts, ADDRESSES_PATH, type AddressesQuery } from './pools/addresses.schemas'
import { getRoutes } from './routes/routes'
import { RoutesOpts, ROUTES_PATH, type RoutesQuery } from './routes/routes.schemas'
import { getTokens } from './tokens/tokens'
import { TokensOpts, TOKENS_PATH, type TokensQuery } from './tokens/tokens.schemas'
import { getVotiumEfficiency, VOTIUM_PATH } from './votium'

type CreateRouterApiServerOptions = { env?: typeof process.env; logger?: boolean; pluginTimeout?: number }

export const createRouterApiServer = ({
  env = process.env,
  logger = true,
  pluginTimeout,
}: CreateRouterApiServerOptions = {}) =>
  createApiServer({ serviceName: 'router-api', env, logger, pluginTimeout })
    .addHook('onSend', async (request, reply, payload) => {
      const cacheable =
        reply.statusCode === 200 && [TOKENS_PATH, ADDRESSES_PATH, VOTIUM_PATH].includes(request.routeOptions.url ?? '')
      reply.header('Cache-Control', cacheable ? PUBLIC_CACHE_CONTROL : 'no-store')
      return payload
    })
    .get<{ Querystring: AddressesQuery }>(ADDRESSES_PATH, AddressesOpts, getPoolAddresses)
    .get<{ Querystring: RoutesQuery }>(ROUTES_PATH, RoutesOpts, getRoutes)
    .get<{ Querystring: TokensQuery }>(TOKENS_PATH, TokensOpts, getTokens)
    .get(VOTIUM_PATH, getVotiumEfficiency)
