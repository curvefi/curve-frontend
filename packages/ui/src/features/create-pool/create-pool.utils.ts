import { fromEntries, maybe, range, type Nullish } from '@primitives/objects.utils'
import type { FieldsOf } from '@ui/lib/validation/types'
import type { CreatePoolInitialPriceField, CreatePoolToken, CreatePoolTokenField, CreatePoolTokenFields } from './types'

export const TWOCRYPTO_TOKEN_COUNT = 2
const DEFAULT_TWOCRYPTO_IMPLEMENTATION = 0

// Only the default implementation uses the v3 adjustment step range.
export const isTwoCryptoV3 = (tokenCount: number | undefined, implementationIndex?: number | string | Nullish) =>
  tokenCount === TWOCRYPTO_TOKEN_COUNT &&
  (implementationIndex == null || implementationIndex === DEFAULT_TWOCRYPTO_IMPLEMENTATION)

export const createPoolTokenField = (index: number): CreatePoolTokenField => `token_${index}`
export const createPoolTokenSymbolField = (index: number): `symbol_${number}` => `symbol_${index}`
export const createPoolTokenDecimalsField = (index: number): `decimals_${number}` => `decimals_${index}`
export const createPoolBasePoolField = (index: number): `basePool_${number}` => `basePool_${index}`
export const createPoolInitialPriceField = (index: number): CreatePoolInitialPriceField => `initialPrice_${index}`

/** Token 0 is the quote unit; only the remaining tokens need an initial price. */
export const getCreatePoolInitialPriceIndices = (tokenCount: number) => range(tokenCount).slice(1)

export const getCreatePoolInitialPrices = <Count extends number | Nullish>(
  values: FieldsOf<CreatePoolTokenFields>,
  tokenCount: Count,
) =>
  maybe(tokenCount, count =>
    getCreatePoolInitialPriceIndices(count).map(index => values[createPoolInitialPriceField(index)] ?? undefined),
  )

export const getCreatePoolTokens = <Count extends number | Nullish>(
  values: FieldsOf<CreatePoolTokenFields>,
  tokenCount: Count,
) =>
  maybe(tokenCount, count =>
    range(count).map(index =>
      maybe(values[createPoolTokenField(index)], address => ({
        address,
        symbol: values[createPoolTokenSymbolField(index)] ?? undefined,
        basePool: values[createPoolBasePoolField(index)] ?? undefined,
        decimals: values[createPoolTokenDecimalsField(index)] ?? undefined,
      })),
    ),
  )

export const getCreatePoolDecimals = <Count extends number | Nullish>(
  values: FieldsOf<CreatePoolTokenFields>,
  tokenCount: Count,
) => maybe(tokenCount, count => range(count).map(index => values[createPoolTokenDecimalsField(index)] ?? undefined))

export const getCreatePoolTokenDefaults = (tokenCount: number, tokens: (CreatePoolToken | undefined)[] = []) => ({
  ...fromEntries<string, CreatePoolTokenFields[keyof CreatePoolTokenFields]>(
    range(Math.max(tokenCount, tokens.length)).flatMap(index => [
      [createPoolTokenField(index), tokens[index]?.address],
      [createPoolTokenSymbolField(index), tokens[index]?.symbol],
      [createPoolBasePoolField(index), tokens[index]?.basePool],
      [createPoolInitialPriceField(index), undefined],
    ]),
  ),
})
