import { API_PREFIX } from '@api-server/routes.constants'
import { type Address, EVM_ADDRESS_HEX_PATTERN } from '@primitives/address.utils'
import { type Decimal, DECIMAL_REGEX } from '@primitives/decimal.utils'
import { type RouteProvider, RouteProviders } from '@primitives/router.utils'

const DECIMAL_PATTERN = DECIMAL_REGEX.source
const WEI_AMOUNT_PATTERN = '^\\d+$'

export const ROUTES_PATH = `${API_PREFIX}router/v1/routes`

const AddressSchema = { type: 'string', pattern: EVM_ADDRESS_HEX_PATTERN.source } as const
const AddressArraySchema = { type: 'array', items: AddressSchema, minItems: 1, maxItems: 1 } as const
const AddressListSchema = { type: 'array', items: AddressSchema, minItems: 1 } as const
const DecimalSchema = { type: 'string', pattern: DECIMAL_PATTERN }
const WeiAmountSchema = { type: 'string', pattern: WEI_AMOUNT_PATTERN } as const
const WeiAmountArraySchema = { type: 'array', items: WeiAmountSchema, minItems: 1, maxItems: 1 } as const

const routesQuerySchema = {
  type: 'object',
  required: ['tokenIn', 'tokenOut'],
  additionalProperties: false,
  properties: {
    chainId: { type: 'integer', minimum: 1, default: 1 },
    router: {
      type: 'array',
      items: { type: 'string', enum: RouteProviders },
      minItems: 1,
      maxItems: RouteProviders.length,
      uniqueItems: true,
    },
    tokenIn: AddressArraySchema,
    tokenOut: AddressArraySchema,
    blacklist: AddressListSchema,
    amountIn: { ...WeiAmountArraySchema, description: 'Amount of tokenIn in wei (integer, no decimals).' },
    amountOut: { ...WeiAmountArraySchema, description: 'Amount of tokenOut in wei (integer, no decimals).' },
    userAddress: AddressSchema,
    zapAddress: AddressSchema,
    controllerAddress: AddressSchema,
    slippage: { type: 'number', minimum: 0 },
  },
} as const

export type RoutesQuery = {
  chainId: number
  router?: RouteProvider[]
  tokenIn: [Address]
  tokenOut: [Address]
  blacklist?: readonly Address[]
  amountIn?: [Decimal]
  amountOut?: [Decimal]
  userAddress?: Address
  zapAddress?: Address
  controllerAddress?: Address
  slippage?: number
}

const routeItemSchema = {
  type: 'object',
  required: ['router', 'routerFeePercentage', 'amountOut', 'createdAt'],
  properties: {
    router: { type: 'string', enum: RouteProviders },
    routerFeePercentage: DecimalSchema,
    amountIn: WeiAmountArraySchema,
    amountOut: WeiAmountArraySchema,
    gas: {
      type: ['string', 'array', 'null'],
      pattern: DECIMAL_PATTERN, // applies only to strings
      items: DecimalSchema, // applies only to arrays
      minItems: 2,
      maxItems: 2,
    },
    priceImpact: { type: ['number', 'null'] },
    createdAt: { type: 'integer' },
    isStableswapRoute: { type: 'boolean' },
    warnings: { type: 'array', items: { type: 'string', enum: ['high-slippage', 'low-exchange-rate'] } },
    tx: {
      type: 'object',
      properties: { data: { type: 'string' }, to: AddressSchema, from: AddressSchema, value: DecimalSchema },
    },
    route: {
      type: 'array',
      items: {
        type: 'object',
        required: ['tokenIn', 'tokenOut', 'protocol', 'action', 'chainId'],
        properties: {
          tokenIn: { type: 'array', items: AddressSchema },
          tokenOut: { type: 'array', items: AddressSchema },
          protocol: { type: 'string' },
          action: { type: 'string' },
          args: { type: 'object', additionalProperties: true },
          chainId: { type: 'integer' },
        },
      },
    },
  },
} as const

const RoutesSchema = { querystring: routesQuerySchema, response: { 200: { type: 'array', items: routeItemSchema } } }

export const RoutesOpts = { schema: RoutesSchema } as const
