import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, describe, expect, it, type TestOptions } from 'vitest'
import { EVM_ADDRESS_HEX_PATTERN } from '@primitives/address.utils'
import { assert, type PartialRecord } from '@primitives/objects.utils'
import { type RouteProvider, type RouterRouteResponse } from '@primitives/router.utils'
import { toWei } from '../../src/router.utils'
import { type RoutesQuery } from '../../src/routes/routes.schemas'

process.loadEnvFile(new URL('../../.env', import.meta.url))

const ADDRESS_REGEX = new RegExp(EVM_ADDRESS_HEX_PATTERN)

const CHAIN_ID_ETHEREUM = '1'
const ETHEREUM_USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48'
const ETHEREUM_USDT = '0xdac17f958d2ee523a2206206994597c13d831ec7'
const ETHEREUM_WETH_CRVUSD = '0xA920De414eA4Ab66b97dA1bFE9e6EcA7d4219635'

const CHAIN_ID_OPTIMISM = '10'
const OPTIMISM_USDC = '0x0b2c639c533813f4aa9d7837caf62653d097ff85'
const OPTIMISM_USDT = '0x94b008aa00579c1307b0ef2c499ad98a8ce58e58'
const OPTIMISM_WSTETH_USDC = '0xb5EC7A3D591877A66BE4f3eafdC4205E98A1BCAA'

const CHAIN_ID_ARBITRUM = '42161'
const ARBITRUM_USDC = '0xaf88d065e77c8cc2239327c5edb3a432268e5831'
const ARBITRUM_USDT = '0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9'
const ARBITRUM_WETH_CRVUSD = '0xB5c6082d3307088C98dA8D79991501E113e6365d'

const CHAIN_ID_ROBINHOOD = '4663'
const ROBINHOOD_GREEN = '0x355bB7F0f6c730e4460d620420a300fa08FF82F3'
const ROBINHOOD_USDG = '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168'

const USD_DECIMALS = 6
const USDG_DECIMALS = 6

type QueryString = { [P in keyof RoutesQuery]?: string | string[] }
type SuccessCase = { query: QueryString; expectedRoutes?: number; retry?: TestOptions['retry'] }
type ErrorResponse = { statusCode: number; code: string; error: string; message: string }
type FailureCase = { query: Partial<QueryString>; expectedResponse: ErrorResponse }

/**
 * Success cases per provider. Curve supports amountIn and amountOut; Enso require amountIn.
 */
const successCasesByProvider: PartialRecord<RouteProvider, Record<string, SuccessCase>> = {
  curve: {
    /** Temporarily disable curve router tests as the old API is slow and causing timeouts. Will be replaced soon hopefully too.
    'ethereum amountIn': {
      query: {
        chainId: CHAIN_ID_ETHEREUM,
        tokenIn: [ETHEREUM_USDC],
        tokenOut: [ETHEREUM_USDT],
        amountIn: [toWei('1000000', USD_DECIMALS)],
      },
    },
    'arbitrum amountOut': {
      query: {
        chainId: CHAIN_ID_ARBITRUM,
        tokenIn: [ARBITRUM_USDC],
        tokenOut: [ARBITRUM_USDT],
        amountOut: [toWei('1000', USD_DECIMALS)],
      },
    },
    */
    'robinhood amountIn': {
      query: {
        chainId: CHAIN_ID_ROBINHOOD,
        tokenIn: [ROBINHOOD_USDG],
        tokenOut: [ROBINHOOD_GREEN],
        amountIn: [toWei('10', USDG_DECIMALS)],
      },
    },
  },
  enso: {
    'ethereum amountIn': {
      query: {
        chainId: CHAIN_ID_ETHEREUM,
        controllerAddress: ETHEREUM_WETH_CRVUSD,
        tokenIn: [ETHEREUM_USDT],
        tokenOut: [ETHEREUM_USDC],
        amountIn: [toWei('1000', USD_DECIMALS)],
        router: ['enso'],
        zapAddress: '0xF977814e90dA44bFA03b6295A0616a897441aceC', // binance hot wallet (largest USDT holder on Ethereum now)
      },
    },
    'arbitrum amountIn': {
      query: {
        chainId: CHAIN_ID_ARBITRUM,
        controllerAddress: ARBITRUM_WETH_CRVUSD,
        tokenIn: [ARBITRUM_USDC],
        tokenOut: [ARBITRUM_USDT],
        amountIn: [toWei('100', USD_DECIMALS)],
        router: ['enso'],
        zapAddress: '0x2Df1c51E09aECF9cacB7bc98cB1742757f163dF7', // Hyperliquid: Deposit Bridge 2 (largest USDC holder on Arbitrum now)
      },
    },
    'optimism amountIn': {
      query: {
        chainId: CHAIN_ID_OPTIMISM,
        controllerAddress: OPTIMISM_WSTETH_USDC,
        tokenIn: [OPTIMISM_USDC],
        tokenOut: [OPTIMISM_USDT],
        amountIn: [toWei('100', USD_DECIMALS)],
        router: ['enso'],
        zapAddress: '0xBA12222222228d8Ba445958a75a0704d566BF2C8', // Balancer Vault
      },
    },
    'arbitrum amountOut': {
      query: {
        chainId: CHAIN_ID_ARBITRUM,
        controllerAddress: ARBITRUM_WETH_CRVUSD,
        tokenIn: [ARBITRUM_USDC],
        tokenOut: [ARBITRUM_USDT],
        amountOut: [toWei('1000', USD_DECIMALS)],
      },
      expectedRoutes: 0, // Enso requires amountIn to return routes
    },
  },
  '0x': {
    'ethereum amountIn': {
      query: {
        chainId: CHAIN_ID_ETHEREUM,
        controllerAddress: ETHEREUM_WETH_CRVUSD,
        tokenIn: [ETHEREUM_USDC],
        tokenOut: [ETHEREUM_USDT],
        amountIn: [toWei('1000', USD_DECIMALS)],
        router: ['0x'],
        zapAddress: '0xF977814e90dA44bFA03b6295A0616a897441aceC',
      },
    },
    'optimism amountIn': {
      query: {
        chainId: CHAIN_ID_OPTIMISM,
        controllerAddress: OPTIMISM_WSTETH_USDC,
        tokenIn: [OPTIMISM_USDC],
        tokenOut: [OPTIMISM_USDT],
        amountIn: [toWei('100', USD_DECIMALS)],
        router: ['0x'],
        zapAddress: '0xBA12222222228d8Ba445958a75a0704d566BF2C8',
      },
    },
    'arbitrum amountIn': {
      query: {
        chainId: CHAIN_ID_ARBITRUM,
        controllerAddress: ARBITRUM_WETH_CRVUSD,
        tokenIn: [ARBITRUM_USDC],
        tokenOut: [ARBITRUM_USDT],
        amountIn: [toWei('100', USD_DECIMALS)],
        router: ['0x'],
        zapAddress: '0x2Df1c51E09aECF9cacB7bc98cB1742757f163dF7',
      },
    },
  },
  'curve-solver': {
    'ethereum amountIn': {
      query: {
        chainId: CHAIN_ID_ETHEREUM,
        tokenIn: [ETHEREUM_USDC],
        tokenOut: [ETHEREUM_USDT],
        amountIn: [toWei('1000', USD_DECIMALS)],
        blacklist: [ETHEREUM_USDC],
        router: ['curve-solver'],
        userAddress: '0xF977814e90dA44bFA03b6295A0616a897441aceC',
      },
    },
    'arbitrum amountIn': {
      query: {
        chainId: CHAIN_ID_ARBITRUM,
        tokenIn: [ARBITRUM_USDC],
        tokenOut: [ARBITRUM_USDT],
        amountIn: [toWei('100', USD_DECIMALS)],
        router: ['curve-solver'],
        userAddress: '0x2Df1c51E09aECF9cacB7bc98cB1742757f163dF7',
      },
    },
    'arbitrum amountOut': {
      query: {
        chainId: CHAIN_ID_ARBITRUM,
        tokenIn: [ARBITRUM_USDC],
        tokenOut: [ARBITRUM_USDT],
        amountOut: [toWei('1000', USD_DECIMALS)],
        router: ['curve-solver'],
        userAddress: '0x2Df1c51E09aECF9cacB7bc98cB1742757f163dF7',
      },
      expectedRoutes: 0,
    },
  },
}

const requiredError = (property: string) => "querystring must have required property '" + property + "'"

const failureCases: Record<string, FailureCase> = {
  'missing tokenIn': {
    query: { chainId: CHAIN_ID_ETHEREUM, tokenOut: [ETHEREUM_USDT] },
    expectedResponse: {
      statusCode: 400,
      code: 'FST_ERR_VALIDATION',
      error: 'Bad Request',
      message: requiredError('tokenIn'),
    },
  },
  'missing tokenOut': {
    query: { chainId: CHAIN_ID_ETHEREUM, tokenIn: [ETHEREUM_USDC] },
    expectedResponse: {
      statusCode: 400,
      code: 'FST_ERR_VALIDATION',
      error: 'Bad Request',
      message: requiredError('tokenOut'),
    },
  },
  'missing token addresses': {
    query: { chainId: CHAIN_ID_ETHEREUM },
    expectedResponse: {
      statusCode: 400,
      code: 'FST_ERR_VALIDATION',
      error: 'Bad Request',
      message: requiredError('tokenIn'),
    },
  },
  'invalid tokenIn format': {
    query: { chainId: CHAIN_ID_ETHEREUM, tokenIn: ['not-an-address'], tokenOut: [ETHEREUM_USDT] },
    expectedResponse: {
      statusCode: 400,
      code: 'FST_ERR_VALIDATION',
      error: 'Bad Request',
      message: `querystring/tokenIn/0 must match pattern "${EVM_ADDRESS_HEX_PATTERN.source}"`,
    },
  },
  'invalid chainId': {
    query: { chainId: 'not-a-number', tokenIn: [ETHEREUM_USDC], tokenOut: [ETHEREUM_USDT] },
    expectedResponse: {
      statusCode: 400,
      code: 'FST_ERR_VALIDATION',
      error: 'Bad Request',
      message: 'querystring/chainId must be integer',
    },
  },
  'too many tokenIn addresses': {
    query: { chainId: CHAIN_ID_ETHEREUM, tokenIn: [ETHEREUM_USDC, ETHEREUM_USDT], tokenOut: [ETHEREUM_USDT] },
    expectedResponse: {
      statusCode: 400,
      code: 'FST_ERR_VALIDATION',
      error: 'Bad Request',
      message: 'querystring/tokenIn must NOT have more than 1 items',
    },
  },
}

describe('GET routes integration', () => {
  let server: FastifyInstance
  beforeAll(async () => {
    // Load the server after the environment file because providers read their keys at import time.
    const { createRouterApiServer } = await import('../../src/server')
    server = createRouterApiServer()
  })
  afterAll(() => server.close())

  Object.entries(successCasesByProvider).forEach(([router, cases]) => {
    Object.entries(cases).forEach(([label, { query, expectedRoutes = 1, retry }]) => {
      // Re-enable live 0x quotes once the CI API key authenticates again.
      it.skipIf(router === '0x')(`returns a valid route for ${router} - ${label}`, { retry }, async () => {
        const { json, body, statusCode } = await server.inject({
          url: '/api/router/v1/routes',
          headers: { 'sec-fetch-site': 'same-origin' },
          query: { ...query, router },
        })
        expect(statusCode, `${router} - ${label} failed with response: ${body}`).toBe(200)

        const payload = json<RouterRouteResponse[]>()
        expect(payload).toHaveLength(expectedRoutes)
        payload.forEach(route => {
          expect(route.router).toBe(router)
          expect(route.amountOut[0]).toMatch(/^[0-9]+\.?[0-9]*$/)
          expect(route.priceImpact).toBeTypeOf(route.priceImpact == null ? typeof null : 'number')
          expect(route.createdAt).toBeTypeOf('number')
          const steps = assert(route.route, `No route steps for ${router} - ${label}`)
          expect(steps).toBeDefined()
          expect(steps.length).toBeGreaterThan(0)

          steps.forEach(step => {
            if (router.startsWith('curve')) expect(step.protocol).toBe(router)
            expect(step.tokenIn.join(',')).toMatch(ADDRESS_REGEX)
            expect(step.tokenOut.join(',')).toMatch(ADDRESS_REGEX)
          })

          const [expectedTokenIn] = query.tokenIn ?? []
          const [expectedTokenOut] = query.tokenOut ?? []
          const lastStep = steps[steps.length - 1]
          expect(steps[0].tokenIn.join(',').toLowerCase()).toBe(expectedTokenIn.toLowerCase())
          expect(lastStep.tokenOut.join(',').toLowerCase()).toBe(expectedTokenOut.toLowerCase())
        })
      })
    })
  })

  Object.entries(failureCases).forEach(([label, { query, expectedResponse }]) => {
    it(`returns validation error for ${label}`, async () => {
      const { statusCode, json } = await server.inject({
        url: '/api/router/v1/routes',
        headers: { 'sec-fetch-site': 'same-origin' },
        query,
      })
      expect(statusCode).toBe(expectedResponse.statusCode)
      expect(json()).toMatchObject(expectedResponse)
    })
  })
})
