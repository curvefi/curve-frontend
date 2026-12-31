import { formatNumber } from '@primitives/number.utils'
import { DEFAULT_DECIMALS, fromEntries, maybe, range, type Nullish } from '@primitives/objects.utils'
import { allTokenFields, poolAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { mapQuery } from '@ui/features/queries/util'
import { decimalDivToPrecision } from '@ui/lib/decimal'
import type { FieldsOf } from '@ui/lib/validation/types'
import { ASSET_TYPES } from './constants'
import type {
  CreatePoolAssetChoiceField,
  CreatePoolAssetTypeField,
  CreatePoolAssetRateField,
  CreatePoolOracleAddressField,
  CreatePoolOracleDecimalsField,
  CreatePoolOracleMethodField,
  CreatePoolOracleAcknowledgedField,
  PoolAssetChoice,
  CreatePoolInputs,
  CreatePoolInitialPriceField,
  CreatePoolToken,
  CreatePoolTokenField,
  CreatePoolTokenFields,
} from './types'

export const createPoolTokenField = (index: number): CreatePoolTokenField => `token_${index}`
export const createPoolTokenSymbolField = (index: number): `symbol_${number}` => `symbol_${index}`
export const createPoolTokenDecimalsField = (index: number): `decimals_${number}` => `decimals_${index}`
export const createPoolBasePoolField = (index: number): `basePool_${number}` => `basePool_${index}`
export const createPoolInitialPriceField = (index: number): CreatePoolInitialPriceField => `initialPrice_${index}`

export const createPoolAssetChoiceField = (index: number): CreatePoolAssetChoiceField => `assetChoice_${index}`
export const createPoolAssetTypeField = (index: number): CreatePoolAssetTypeField => `assetType_${index}`
export const createPoolAssetRateField = (index: number): CreatePoolAssetRateField => `assetRate_${index}`
export const createPoolOracleAddressField = (index: number): CreatePoolOracleAddressField => `oracleAddress_${index}`
export const createPoolOracleDecimalsField = (index: number): CreatePoolOracleDecimalsField => `oracleDecimals_${index}`
export const createPoolOracleMethodField = (index: number): CreatePoolOracleMethodField => `oracleMethod_${index}`
export const createPoolOracleAcknowledgedField = (index: number): CreatePoolOracleAcknowledgedField =>
  `oracleAcknowledged_${index}`

export const getAssetChoiceUpdates = (index: number, choice: PoolAssetChoice) => ({
  ...fromEntries([[createPoolAssetChoiceField(index), choice]]),
  ...fromEntries([[createPoolOracleAcknowledgedField(index), false]]),
})

export function getAssetSummary(token: CreatePoolToken | undefined) {
  const asset = token?.stableswap
  if (!asset) return maybe(token, coin => (coin.basePool ? ASSET_TYPES.basePool.label : ASSET_TYPES.standard.label))
  const rate = asset.rate.data
  return mapQuery(asset.type, type => {
    const { label, variableRate } = ASSET_TYPES[type]
    if (rate && variableRate) return `${label} · ${formatNumber(rate, 'token.precise')}`
    return label
  })
}

/** Token 0 is the quote unit; only the remaining tokens need an initial price. */
export const getCreatePoolInitialPriceIndices = (tokenCount: number) => range(tokenCount).slice(1)

export const getCreatePoolInitialPrices = <Count extends number | Nullish>(
  values: FieldsOf<CreatePoolTokenFields>,
  tokenCount: Count,
) =>
  maybe(tokenCount, count =>
    getCreatePoolInitialPriceIndices(count).map(index => values[createPoolInitialPriceField(index)] ?? undefined),
  )

function getReorderedPrices(values: CreatePoolInputs, order: number[]) {
  // The original quote token is worth one unit of itself.
  const prices = ['1', ...getCreatePoolInitialPrices(values, values.tokenCount)] as const
  const [quotePrice, ...assetPrices] = order.map(index => prices[index])
  if (order[0] === 0) return assetPrices

  const bothQuotesSelected = values.token_0 && values[createPoolTokenField(order[0])]
  if (!bothQuotesSelected || !quotePrice || Number(quotePrice) <= 0) return assetPrices.map(() => undefined)

  return assetPrices.map(price => maybe(price, value => decimalDivToPrecision(value, quotePrice, DEFAULT_DECIMALS)))
}

export function getTokenSwap(values: CreatePoolInputs, indexFrom: number) {
  const tokens = getCreatePoolTokens(values, values.tokenCount)
  const order = range(values.tokenCount)
  order[indexFrom] = indexFrom + 1
  order[indexFrom + 1] = indexFrom
  return {
    tokens: order.map(i => tokens[i]),
    amounts: fromEntries(order.map((from, to) => [poolAmountField(to), values[poolAmountField(from)]])),
    prices: fromEntries(
      getReorderedPrices(values, order).map((price, i) => [createPoolInitialPriceField(i + 1), price]),
    ),
  }
}

export const getCreatePoolLiquidityFields = (count: number) => [
  ...allTokenFields(count),
  ...range(count).map(createPoolTokenDecimalsField),
]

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
