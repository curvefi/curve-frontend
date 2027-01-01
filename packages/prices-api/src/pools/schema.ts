import { z } from 'zod/v4'
import { notFalsy } from '@primitives/objects.utils'
import { address, camelizeKeys, chain, decimal, hex, sortDirection, timestamp } from '../schemas'
import { MAX_USER_POOL_PAGE_SIZE } from './constants'

const rawCoin = z.object({ pool_index: z.number(), symbol: z.string(), address })

const coin = rawCoin.extend({ decimals: z.number().nullable().optional() }).transform(camelizeKeys)

const pool = z
  .object({
    name: z.string(),
    address,
    pool_type: z.string().nullable().optional(),
    implementation_address: address.nullable().optional(),
    n_coins: z.number(),
    tvl_usd: z.number(),
    trading_volume_24h: z.number(),
    trading_fee_24h: z.number(),
    liquidity_volume_24h: z.number(),
    liquidity_fee_24h: z.number(),
    lp_token_address: address,
    lp_token_symbol: z.string(),
    lp_token_supply: z.number(),
    balances: z.array(z.number()).optional(),
    balances_usd: z.array(z.number().nullable()).optional(),
    coins: z.array(coin).optional(),
    base_daily_apr: z.number(),
    base_weekly_apr: z.number(),
    virtual_price: z.number(),
    pool_methods: z.array(z.string()).optional(),
  })
  .transform(camelizeKeys)
  .transform(({ nCoins, balances, balancesUsd, coins, poolMethods, ...data }) => ({
    ...data,
    numCoins: nCoins,
    balances: balances ?? [],
    balancesUsd: balancesUsd?.map(balance => balance ?? 0) ?? [],
    coins: coins ?? [],
    poolMethods: poolMethods ?? [],
  }))

const poolTotals = z
  .object({
    total_tvl: z.number(),
    trading_volume_24h: z.number(),
    trading_fee_24h: z.number(),
    liquidity_volume_24h: z.number(),
    liquidity_fee_24h: z.number(),
  })
  .transform(camelizeKeys)
  .transform(({ totalTvl, ...data }) => ({ ...data, tvl: totalTvl }))

const volume = z.object({ timestamp, volume: z.number(), fees: z.number() })

const tvl = z
  .object({
    timestamp,
    tvl_usd: z.number().nullable().optional(),
    balances: z.array(z.number()),
    token_prices: z.array(z.number().nullable()),
  })
  .transform(camelizeKeys)
  .transform(({ timestamp, tvlUsd, balances, tokenPrices }) => ({
    timestamp,
    tvlUSD: tvlUsd ?? 0,
    balances: [...balances],
    tokenPrices: tokenPrices.map(price => price ?? 0),
  }))

const tradeToken = z
  .object({ symbol: z.string(), address, pool_index: z.number(), event_index: z.number() })
  .transform(camelizeKeys)

const poolTradeData = z
  .object({
    sold_id: z.number(),
    bought_id: z.number(),
    token_sold: address.optional(),
    token_bought: address.optional(),
    token_sold_symbol: z.string().optional(),
    token_bought_symbol: z.string().optional(),
    tokens_sold: z.number(),
    tokens_sold_usd: z.number().nullable(),
    tokens_bought: z.number(),
    tokens_bought_usd: z.number().nullable(),
    block_number: z.number(),
    time: timestamp,
    transaction_hash: address,
    buyer: address,
    usd_fee: z.number().nullable(),
  })
  .transform(camelizeKeys)

type TradeTokenData = z.infer<typeof tradeToken>
type PoolTradeData = z.infer<typeof poolTradeData>

const transformPoolTrade = (data: PoolTradeData, tokenSold?: TradeTokenData, tokenBought?: TradeTokenData) => ({
  soldId: data.soldId,
  boughtId: data.boughtId,
  tokenSold: data.tokenSold ?? requireTradeToken(tokenSold, data.soldId).address,
  tokenBought: data.tokenBought ?? requireTradeToken(tokenBought, data.boughtId).address,
  tokenSoldSymbol: data.tokenSoldSymbol ?? requireTradeToken(tokenSold, data.soldId).symbol,
  tokenBoughtSymbol: data.tokenBoughtSymbol ?? requireTradeToken(tokenBought, data.boughtId).symbol,
  tokensSold: data.tokensSold,
  tokensSoldUsd: data.tokensSoldUsd,
  tokensBought: data.tokensBought,
  tokensBoughtUsd: data.tokensBoughtUsd,
  blockNumber: data.blockNumber,
  time: data.time,
  txHash: data.transactionHash,
  buyer: data.buyer,
  usdFee: data.usdFee ?? 0,
})

const requireTradeToken = (token: TradeTokenData | undefined, tokenId: number) => {
  if (!token) {
    throw new Error(`Missing token metadata for pool trade token id ${tokenId}`)
  }

  return token
}

const getTradeToken = (tokenId: number, ...tokens: TradeTokenData[]) =>
  tokens.find(token => token.poolIndex === tokenId || token.eventIndex === tokenId)

const allPoolTrade = z
  .object({
    sold_id: z.number(),
    bought_id: z.number(),
    tokens_sold: z.number(),
    tokens_sold_usd: z.number().nullable(),
    tokens_bought: z.number(),
    tokens_bought_usd: z.number().nullable(),
    price: z.number(),
    block_number: z.number(),
    time: timestamp,
    transaction_hash: address,
    buyer: address,
    fee: z.number(),
    usd_fee: z.number().nullable(),
    token_sold: tradeToken,
    token_bought: tradeToken,
    pool_state: z.unknown().nullable(),
  })
  .transform(camelizeKeys)
  .transform(({ transactionHash, usdFee, ...data }) => ({ ...data, txHash: transactionHash, usdFee: usdFee ?? 0 }))

const poolLiquidityEventType = z.enum([
  'AddLiquidity',
  'RemoveLiquidity',
  'RemoveLiquidityOne',
  'RemoveLiquidityImbalance',
])
export type PoolLiquidityEventType = z.infer<typeof poolLiquidityEventType>

const poolLiquidityEvent = z
  .object({
    liquidity_event_type: poolLiquidityEventType,
    token_amounts: z.array(z.number()).nullable(),
    fees: z.array(z.number()).nullable(),
    token_supply: z.number().nullable(),
    block_number: z.number(),
    time: timestamp,
    transaction_hash: address,
    provider: address,
  })
  .transform(camelizeKeys)
  .transform(({ transactionHash, tokenAmounts, fees, tokenSupply, liquidityEventType, ...data }) => ({
    ...data,
    eventType: liquidityEventType,
    tokenAmounts: tokenAmounts ? [...tokenAmounts] : [],
    fees: fees ? [...fees] : [],
    tokenSupply: tokenSupply ?? 0,
    txHash: transactionHash,
  }))

const activityTradeToken = rawCoin.extend({ event_index: z.int().nullish() })

const tradeEventData = z.object({
  kind: z.literal('trade'),
  sold_id: z.int(),
  bought_id: z.int(),
  token_sold: activityTradeToken,
  token_bought: activityTradeToken,
  tokens_sold: z.number().nullable(),
  tokens_sold_usd: z.number().nullish(),
  tokens_bought: z.number().nullable(),
  tokens_bought_usd: z.number().nullish(),
  price: z.number().nullable(),
  log_index: z.int().nullish(),
  buyer: address,
  fee: z.number().nullish(),
  usd_fee: z.number().nullish(),
})

const liquidityEventData = z.object({
  kind: z.literal('liquidity'),
  liquidity_event_type: poolLiquidityEventType.nullable(),
  token_amounts: z.array(z.number()).nullish(),
  fees: z.array(z.number()).nullish(),
  token_supply: z.number().nullish(),
  provider: address,
})

const poolActivityEvent = z
  .object({
    time: timestamp,
    block_number: z.int(),
    transaction_hash: hex.nullable(),
    amount_usd: z.number().nullable(),
    event_data: z.discriminatedUnion('kind', [tradeEventData, liquidityEventData]),
  })
  .transform(camelizeKeys)
  .transform(({ transactionHash, ...data }) => ({ ...data, txHash: transactionHash }))

const poolSnapshot = z
  .object({
    timestamp,
    a: z.number().nullable(),
    fee: z.number().nullable(),
    admin_fee: z.number().nullable(),
    virtual_price: z.number().nullable(),
    xcp_profit: z.number().nullable(),
    xcp_profit_a: z.number().nullish(),
    base_daily_apr: z.number().nullable(),
    base_weekly_apr: z.number().nullable(),
    crv_apr: z.number().nullish(),
    offpeg_fee_multiplier: z.number().nullable(),
    gamma: z.number().nullable(),
    mid_fee: z.number().nullable(),
    out_fee: z.number().nullable(),
    fee_gamma: z.number().nullable(),
    allowed_extra_profit: z.number().nullish(),
    adjustment_step: z.union([z.number(), z.tuple([z.number(), z.number()])]).nullable(),
    ma_half_time: z.number().nullable(),
    price_scale: z.array(z.number()).nullable(),
    price_oracle: z.array(z.number()).nullable(),
    block_number: z.number().nullable(),
  })
  .transform(({ adjustment_step: adjustmentStep, ...data }) => ({ ...camelizeKeys(data), adjustmentStep }))

const metadataCoin = rawCoin.extend({ decimals: z.number().nullable() }).transform(camelizeKeys)

const oracle = z
  .object({
    oracle_address: address.nullable(),
    method_id: z.string().nullable(),
    method: z.string().nullable(),
    is_verified: z.boolean(),
  })
  .transform(camelizeKeys)

const poolType = z.enum([
  'main',
  'crypto',
  'factory',
  'factory_crypto',
  'crvusd',
  'factory_tricrypto',
  'stableswapng',
  'twocryptong',
  'fxswap',
])
export type PoolType = z.infer<typeof poolType>
export type V2PoolFilterType = Extract<
  PoolType,
  'main' | 'factory' | 'crypto' | 'crvusd' | 'factory_tricrypto' | 'stableswapng'
>

const v2Coin = rawCoin
  .extend({ name: z.string().nullable().optional(), decimals: z.number().nullable().optional() })
  .transform(camelizeKeys)

const v2ExtraRewardApr = z
  .object({
    address: address.nullable().optional(),
    symbol: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    decimals: z.number().nullable().optional(),
    price: z.number().nullable().optional(),
    apr: z.number(),
  })
  .transform(camelizeKeys)

const v2Gauge = z
  .object({ address, is_killed: z.boolean().optional() })
  .transform(camelizeKeys)
  .transform(({ isKilled, ...data }) => ({ ...data, isKilled: isKilled ?? false }))

// Sorry for the lack of a better name, but these are just a select few shared props between pool and user pool props
const poolProperties = z.object({
  chain_id: z.number(),
  pool_type: poolType.nullable().optional(),
  tradeable_coins: z.array(v2Coin).default([]),
  base_daily_apr: z.number().nullable().optional(),
  base_weekly_apr: z.number().nullable().optional(),
  crv_apr: z.number().nullable().optional(),
  crv_apr_boosted: z.number().nullable().optional(),
  extra_rewards_apr: z.array(v2ExtraRewardApr).default([]),
})

const userPoolPosition = poolProperties
  .extend({
    pool_name: z.string(),
    pool_address: address,
    lp_token_address: address,
    lp_balance: decimal,
    gauge_balance: decimal,
  })
  .transform(camelizeKeys)
  .transform(({ poolName, poolAddress, ...data }) => ({ ...data, name: poolName, address: poolAddress }))

const v2PoolProperties = poolProperties.extend({
  name: z.string(),
  address,
  creation_date: timestamp.nullable(),
  is_metapool: z.boolean().nullable().optional(),
  base_pool: address.nullable().optional(),
  tvl_usd: z.number().nullable().optional(),
  trading_volume_24h: z.number(),
  trading_fee_24h: z.number(),
  liquidity_volume_24h: z.number(),
  liquidity_fee_24h: z.number(),
  coins: z.array(v2Coin),
  vyper_version: z.string().nullable().optional(),
  gauges: z.array(v2Gauge).optional(),
})

const v2Pool = v2PoolProperties.transform(camelizeKeys).transform(({ gauges, ...data }) => {
  const poolGauges = gauges ?? []

  return { ...data, gauge: poolGauges[0] ?? null, gauges: poolGauges }
})

const v2PoolDetails = v2PoolProperties
  .extend({
    creation_date: timestamp.nullable().optional(),
    registry_type: poolType.nullable().optional(),
    lp_token_address: address,
    n_coins: z.number(),
    balances: z.array(z.number()).default([]),
    balances_usd: z.array(z.number().nullable()).default([]),
    gauges: z.array(address).default([]),
    metapool: z.boolean().nullable().optional(),
    info: z
      .object({ implementation_address: address.nullable().optional(), has_donations: z.boolean() })
      .transform(camelizeKeys),
  })
  .transform(camelizeKeys)
  .transform(({ balancesUsd, ...data }) => ({ ...data, balancesUsd: balancesUsd.map(balance => balance ?? 0) }))

const v2PoolRegistry = z.object({ chain_id: z.number(), address, type: poolType }).transform(camelizeKeys)

export const v2PoolSortField = z.enum([
  'name',
  'aggregate_apr',
  'base_daily_apr',
  'base_weekly_apr',
  'crv_apr',
  'rewards_apr',
  'creation_date',
  'volume',
  'tvl',
])
export type V2PoolSortField = z.infer<typeof v2PoolSortField>

export type SortDirection = z.infer<typeof sortDirection>

const v2PoolChain = z.object({ chain_id: z.number(), name: z.string() }).transform(camelizeKeys)
const litePoolChain = z
  .object({ chain_id: z.union([z.number(), z.string()]), name: z.string() })
  .transform(camelizeKeys)

const litePoolCoin = z
  .object({
    address,
    usd_price: z.number().nullable().optional(),
    decimals: z.string().nullable().optional(),
    is_base_pool_lp_token: z.boolean().default(false),
    symbol: z.string().nullable().optional(),
    pool_balance: z.string().nullable().optional(),
  })
  .transform(camelizeKeys)

const litePoolGaugeExtraRewardAprData = z
  .object({
    is_reward_still_active: z.boolean(),
    token_price: z.number().nullable().optional(),
    rate: z.number(),
    total_supply: z.number(),
  })
  .transform(camelizeKeys)

const litePoolGaugeExtraRewardMetaData = z
  .object({ rate: z.string(), period_finish: z.number() })
  .transform(camelizeKeys)

const litePoolGaugeExtraReward = z
  .object({
    gauge_address: address,
    token_address: address,
    token_price: z.number().nullable().optional(),
    name: z.string(),
    symbol: z.string(),
    decimals: z.string(),
    apr_data: litePoolGaugeExtraRewardAprData,
    apr: z.number().nullable().optional(),
    meta_data: litePoolGaugeExtraRewardMetaData,
  })
  .transform(camelizeKeys)

const litePoolGaugeData = z
  .object({
    working_supply: z.string().nullable().optional(),
    total_supply: z.string().nullable().optional(),
    gauge_relative_weight: z.string().nullable().optional(),
    gauge_future_relative_weight: z.string().nullable().optional(),
    get_gauge_weight: z.string().nullable().optional(),
    inflation_rate: z.number().nullable().optional(),
  })
  .transform(camelizeKeys)

const litePool = z
  .object({
    id: z.string(),
    chain_id: z.number(),
    address,
    registry_id: z.string(),
    name: z.string().nullable().optional(),
    symbol: z.string().nullable().optional(),
    total_supply: z.string().nullable().optional(),
    factory: z.boolean().nullable().optional(),
    tvl: z.number().default(0),
    coins: z.array(litePoolCoin).optional(),
    price_oracles: z.array(z.union([z.number(), z.string(), z.null()])).optional(),
    virtual_price: z.union([z.number(), z.string(), z.null()]).optional(),
    amplification_coefficient: z.string().nullable().optional(),
    implementation_address: address.nullable().optional(),
    lp_token_address: address.nullable().optional(),
    lp_token_price: z.number().nullable().optional(),
    is_meta_pool: z.boolean().default(false),
    is_broken: z.boolean().default(false),
    gauge_address: address.nullable().optional(),
    root_gauge_address: address.nullable().optional(),
    gauge_crv_apr: z.array(z.number()).nullable().optional(),
    gauge_extra_rewards: z.array(litePoolGaugeExtraReward).optional(),
    gauge_is_killed: z.boolean().nullable().optional(),
    gauge_has_crv: z.boolean().nullable().optional(),
    gauge_data: litePoolGaugeData.nullable().optional(),
  })
  .transform(camelizeKeys)

export const getPoolsResponse = z
  .object({ chain: z.string(), total: poolTotals, data: z.array(pool) })
  .transform(({ chain, total, data }) => ({ chain, totals: total, pools: data }))

export const getPoolResponse = pool
export const getPoolV2Response = v2PoolDetails
export const listPoolsResponse = z
  .object({ page: z.number().optional(), pagination: z.number().optional(), count: z.number(), pools: z.array(v2Pool) })
  .transform(({ page, pagination, count, pools }) => ({
    page: page ?? 1,
    pagination: pagination ?? pools.length,
    count,
    pools,
  }))

export const listPoolRegistriesResponse = z.object({ data: z.array(v2PoolRegistry) }).transform(({ data }) => data)
export const listPoolChainsResponse = z.object({ data: z.array(v2PoolChain) }).transform(({ data }) => data)

export const listLitePoolChainsResponse = z
  .object({
    success: z.boolean(),
    data: z.object({
      platforms: z.record(z.string(), z.array(z.string())),
      platforms_metadata: z.record(z.string(), litePoolChain),
    }),
    generated_time_ms: z.number(),
  })
  .transform(({ data: { platforms, platforms_metadata: platformMetadata } }) =>
    Object.keys(platforms).flatMap(platform => notFalsy(platformMetadata[platform])),
  )

export const listLitePoolsResponse = z
  .object({
    success: z.boolean(),
    data: z.object({ pool_data: z.array(litePool).optional(), tvl: z.number().default(0) }).transform(camelizeKeys),
    generated_time_ms: z.number(),
  })
  .transform(camelizeKeys)
  .transform(({ data, generatedTimeMs }) => ({ pools: data.poolData ?? [], totalTvl: data.tvl, generatedTimeMs }))

export const getLitePoolDeploymentResponse = z
  .object({
    data: z.object({
      config: z.object({
        native_currency_symbol: z.string(),
        native_token: address.nullish(),
        wrapped_native_token: address,
      }),
    }),
  })
  .transform(({ data: { config } }) => camelizeKeys(config))

export const getUserPoolPositionsResponse = z
  .object({
    page: z.number().int().positive(),
    pagination: z.number().int().positive().max(MAX_USER_POOL_PAGE_SIZE),
    count: z.number().int().nonnegative(),
    chain_id: z.number(),
    user: address,
    positions: z.array(userPoolPosition).default([]),
  })
  .transform(camelizeKeys)

export const getVolumeResponse = z.object({ data: z.array(volume) }).transform(({ data }) => data)
export const getTvlResponse = z.object({ data: z.array(tvl) }).transform(({ data }) => data)

export const getPoolTradesResponse = z
  .object({
    chain,
    address,
    main_token: tradeToken,
    reference_token: tradeToken,
    data: z.array(poolTradeData),
    page: z.number().optional(),
    per_page: z.number().optional(),
    count: z.number().optional(),
  })
  .transform(camelizeKeys)
  .transform(({ data: trades, page, perPage, count, ...data }) => ({
    ...data,
    trades: trades.map(trade =>
      transformPoolTrade(
        trade,
        getTradeToken(trade.soldId, data.mainToken, data.referenceToken),
        getTradeToken(trade.boughtId, data.mainToken, data.referenceToken),
      ),
    ),
    page: page ?? 1,
    perPage: perPage ?? trades.length,
    count: count ?? trades.length,
  }))

export const getAllPoolTradesResponse = z
  .object({ chain, address, data: z.array(allPoolTrade), page: z.number(), per_page: z.number(), count: z.number() })
  .transform(camelizeKeys)
  .transform(({ data: trades, ...data }) => ({ ...data, trades }))

export const getPoolLiquidityEventsResponse = z
  .object({
    chain,
    address,
    data: z.array(poolLiquidityEvent),
    page: z.number(),
    per_page: z.number(),
    count: z.number(),
  })
  .transform(camelizeKeys)
  .transform(({ data: events, ...data }) => ({ ...data, events }))

export const getPoolActivityResponse = z
  .object({ chain, address, data: z.array(poolActivityEvent), page: z.int(), per_page: z.int(), count: z.int() })
  .transform(({ data: events, per_page: perPage, ...data }) => ({ ...data, perPage, events }))

export const getPoolSnapshotsResponse = z
  .object({ chain: z.string(), address: z.string(), data: z.array(poolSnapshot) })
  .transform(({ data }) => data)

export const getPoolMetadataResponse = z
  .object({
    name: z.string(),
    registry: address,
    registry_type: z.string(),
    lp_token_address: address,
    coins: z.array(metadataCoin),
    gauges: z.array(z.string()),
    pool_type: poolType,
    implementation_address: address.nullable().optional(),
    metapool: z.boolean(),
    base_pool: address.nullable(),
    asset_types: z.array(z.number()).nullable(),
    oracles: z.array(oracle.nullable()).nullable(),
    vyper_version: z.string().nullable(),
    deployment_tx: z.string().nullable(),
    deployment_block: z.number().nullable(),
    deployment_date: timestamp.nullable(),
    has_donations: z.boolean(),
  })
  .transform(camelizeKeys)
  .transform(({ deploymentDate, gauges, assetTypes, oracles = null, ...data }) => ({
    ...data,
    gauges: [...gauges],
    assetTypes: assetTypes ? [...assetTypes] : null,
    oracles,
    deploymentDate: deploymentDate ?? null,
  }))

export type PoolCoin = z.infer<typeof pool>['coins'][number]
export type PoolsTotals = z.infer<typeof poolTotals>
export type Pool = z.infer<typeof pool>
export type V2Gauge = z.infer<typeof v2Gauge>
export type V2Pool = z.infer<typeof v2Pool>
export type V2PoolDetails = z.infer<typeof v2PoolDetails>
export type V2PoolRegistry = z.infer<typeof v2PoolRegistry>
export type V2PoolChain = z.infer<typeof v2PoolChain>
export type LitePoolChain = z.infer<typeof litePoolChain>
export type ListLitePoolChainsResponse = z.infer<typeof listLitePoolChainsResponse>
export type LitePoolCoin = z.infer<typeof litePoolCoin>
export type LitePoolGaugeExtraReward = z.infer<typeof litePoolGaugeExtraReward>
export type LitePoolGaugeData = z.infer<typeof litePoolGaugeData>
export type LitePool = z.infer<typeof litePool>
export type ListLitePoolsResponse = z.infer<typeof listLitePoolsResponse>
export type UserPoolPositionsResponse = z.infer<typeof getUserPoolPositionsResponse>
export type Volume = z.infer<typeof volume>
export type Tvl = z.infer<typeof tvl>
export type TradeToken = z.infer<typeof tradeToken>
export type PoolTrade = ReturnType<typeof transformPoolTrade>
export type AllPoolTrade = z.infer<typeof allPoolTrade>
export type PoolLiquidityEvent = z.infer<typeof poolLiquidityEvent>
export type PoolActivityEvent = z.infer<typeof poolActivityEvent>
export type PoolSnapshot = z.infer<typeof poolSnapshot>
export type MetadataCoin = z.infer<typeof metadataCoin>
export type Oracle = z.infer<typeof oracle>
export type PoolMetadata = z.infer<typeof getPoolMetadataResponse>
