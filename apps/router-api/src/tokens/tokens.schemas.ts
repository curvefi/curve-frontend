import { API_PREFIX } from '@api-server/routes.constants'
import { EVM_ADDRESS_HEX_PATTERN } from '@primitives/address.utils'

export const TOKENS_PATH = `${API_PREFIX}router/v1/tokens`

export type TokensQuery = { chainId: number }

const tokensQuerySchema = {
  type: 'object',
  required: ['chainId'],
  additionalProperties: false,
  properties: { chainId: { type: 'integer', minimum: 1 } },
} as const

const tokenMetadataSchema = {
  type: 'object',
  required: ['decimals', 'symbol'],
  additionalProperties: false,
  properties: {
    decimals: { type: 'integer', minimum: 0 },
    symbol: { type: 'string' },
    lp: { type: 'boolean', const: true },
    volume: { type: 'number', minimum: 0 },
  },
} as const

const tokensResponseSchema = {
  type: 'object',
  additionalProperties: false,
  patternProperties: { [EVM_ADDRESS_HEX_PATTERN.source]: tokenMetadataSchema },
} as const

export const TokensOpts = {
  schema: { querystring: tokensQuerySchema, response: { 200: tokensResponseSchema } },
} as const
