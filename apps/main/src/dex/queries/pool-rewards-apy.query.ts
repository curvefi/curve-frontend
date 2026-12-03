import { BigNumber } from 'bignumber.js'
import type { ChainId } from '@/dex/types/main.types'
import type { LitePool, V2PoolDetails } from '@curvefi/prices-api/pools'
import { requireLib } from '@evm-ui/features/connect-wallet'
import { isLiteChain } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { PoolParams, PoolQuery } from '@evm-ui/queries/query-types'
import { curvePoolValidationSuite, curvePoolWithRpcValidationSuite } from '@evm-ui/queries/validation/pool-validation'
import { isValidAddress } from '@evm-ui/utils'
import { maybe, notFalsy } from '@primitives/objects.utils'
import { invalidateLitePoolList, useLitePoolList } from '@ui/features/pool-list/queries/lite-pool-list.query'
import { invalidatePoolPricesApi, usePoolPricesApi } from '@ui/features/pools/queries/pool-prices-api.query'
import { fallbackQ, mapQuery, q, type Range } from '@ui/features/queries/util'

export type RewardOther = {
  apy: number
  decimals: number | null
  gaugeAddress: string | null
  name: string | null
  symbol: string
  tokenAddress: string
  tokenPrice: number | null
}

const poolPricesApiRewardsApy = (pool: V2PoolDetails) => ({
  base:
    pool.baseDailyApr == null && pool.baseWeeklyApr == null
      ? null
      : {
          day: maybe(pool.baseDailyApr, apr => new BigNumber(apr).toFixed(8)) ?? null,
          week: maybe(pool.baseWeeklyApr, apr => new BigNumber(apr).toFixed(8)) ?? null,
        },
  other: pool.extraRewardsApr.flatMap(({ address, apr, decimals, name, symbol, price }) =>
    notFalsy(
      address &&
        apr > 0 && {
          apy: apr,
          decimals: decimals ?? null,
          gaugeAddress: pool.gauges[0] ?? null,
          name: name ?? null,
          symbol: symbol || name || address,
          tokenAddress: address,
          tokenPrice: price ?? null,
        },
    ),
  ),
  crv:
    pool.gauges.length === 0
      ? ([0, 0] satisfies Range<number>)
      : pool.crvApr == null && pool.crvAprBoosted == null
        ? null
        : ([pool.crvApr ?? null, pool.crvAprBoosted ?? null] satisfies Range<number | null>),
})

const poolLiteApiRewardsApy = (pool: LitePool): ReturnType<typeof poolPricesApiRewardsApy> => ({
  base: null,
  other: (pool.gaugeExtraRewards ?? []).flatMap(({ apr, decimals, tokenPrice, ...reward }) =>
    notFalsy(
      apr != null && apr > 0 && { ...reward, apy: apr, decimals: Number(decimals), tokenPrice: tokenPrice ?? null },
    ),
  ),
  crv:
    isValidAddress(pool.gaugeAddress ?? '') && pool.gaugeHasCrv !== false
      ? pool.gaugeCrvApr?.length
        ? [pool.gaugeCrvApr[0] ?? null, pool.gaugeCrvApr[1] ?? null]
        : null
      : [0, 0],
})

const { useQuery: usePoolBaseApy, invalidate: invalidatePoolBaseApy } = hydratedQueryFactory({
  category: 'dex.pool',
  queryKey: ({ chainId, poolAddress }: PoolParams<ChainId>) =>
    ({ name: 'stats.baseApy', chainId, poolAddress }) as const,
  queryFn: async ({ chainId, poolAddress }: PoolQuery<ChainId>) => {
    if (isLiteChain(chainId)) return null // The app's lite-chain path does not expose base APY.
    const pool = requireLib('curveApi').getPool(poolAddress)
    const { day, week } = await pool.stats.baseApy()
    return { day: new BigNumber(day).toFixed(8), week: new BigNumber(week).toFixed(8) }
  },
  validationSuite: curvePoolValidationSuite,
})

const { useQuery: usePoolRewardTokensApy, invalidate: invalidatePoolRewardTokensApy } = hydratedQueryFactory({
  category: 'dex.pool',
  queryKey: ({ chainId, poolAddress }: PoolParams<ChainId>) =>
    ({ name: 'stats.rewardsApy', chainId, poolAddress }) as const,
  queryFn: async ({
    chainId,
    poolAddress,
  }: PoolQuery<ChainId>): Promise<{ other: RewardOther[]; crv: Range<number> | null }> => {
    const pool = requireLib('curveApi').getPool(poolAddress)
    if (!isValidAddress(pool.gauge.address)) return { other: [], crv: [0, 0] }

    const rewardsOnly = pool.rewardsOnly()
    const rewards = await pool.stats.rewardsApy(/* useApi */ false)
    const crv = rewardsOnly ? (rewards.find(({ symbol }) => symbol === 'CRV')?.apy ?? 0) : null
    return {
      other: rewards
        .filter(({ symbol, apy }) => apy > 0 && ((!rewardsOnly && chainId !== 8453) || symbol !== 'CRV'))
        .map(reward => ({ ...reward, decimals: null, name: null, tokenPrice: null })),
      // Only rewards-only gauges use this request as their CRV APR source.
      crv: crv != null && !Number.isNaN(crv) ? [crv, crv] : null,
    }
  },
  validationSuite: curvePoolWithRpcValidationSuite,
})

const { useQuery: usePoolTokenApy, invalidate: invalidatePoolTokenApy } = hydratedQueryFactory({
  category: 'dex.pool',
  queryKey: ({ chainId, poolAddress }: PoolParams<ChainId>) =>
    ({ name: 'stats.tokenApy', chainId, poolAddress }) as const,
  queryFn: async ({ poolAddress }: PoolQuery<ChainId>): Promise<Range<number> | null> => {
    const pool = requireLib('curveApi').getPool(poolAddress)
    if (!isValidAddress(pool.gauge.address)) return [0, 0]
    if (pool.rewardsOnly()) return null
    const apy = await pool.stats.tokenApy(/* useApi */ false)
    return apy.some(Number.isNaN) ? null : apy
  },
  validationSuite: curvePoolWithRpcValidationSuite,
})

export const invalidatePoolRewardsApy = (params: PoolParams<ChainId>) =>
  Promise.all(
    [
      invalidatePoolBaseApy,
      invalidatePoolRewardTokensApy,
      invalidatePoolTokenApy,
      invalidatePoolPricesApi,
      invalidateLitePoolList,
    ].map(invalidate => invalidate(params)),
  )

const useApiRewardsApy = ({ chainId, poolAddress }: PoolParams<ChainId>) => {
  const lite = chainId != null && isLiteChain(chainId)
  const prices = mapQuery(usePoolPricesApi({ chainId, poolAddress }, !lite), poolPricesApiRewardsApy)
  const litePools = useLitePoolList({ chainId }, lite)
  const liteRewards = mapQuery(
    litePools,
    ({ pools }) =>
      maybe(
        pools.find(pool => pool.address.toLowerCase() === poolAddress?.toLowerCase()),
        poolLiteApiRewardsApy,
      ) ?? null,
  )
  return lite ? liteRewards : prices
}

const usePoolRewardSources = (params: PoolParams<ChainId>) => {
  const api = useApiRewardsApy(params)
  const rewards = usePoolRewardTokensApy(params)
  return {
    base: mapQuery(api, m => m?.base ?? null),
    other: fallbackQ(
      mapQuery(rewards, m => m.other),
      mapQuery(api, m => m?.other ?? null),
    ),
    crv: fallbackQ(
      q(usePoolTokenApy(params)),
      mapQuery(rewards, m => m.crv),
      mapQuery(api, m => m?.crv ?? null),
    ),
  }
}

export const usePoolCrvApy = (params: PoolParams<ChainId>) => usePoolRewardSources(params).crv

export const usePoolRewardsApy = (params: PoolParams<ChainId>) => {
  const rewards = usePoolRewardSources(params)
  return { ...rewards, base: fallbackQ(q(usePoolBaseApy(params)), rewards.base) }
}
