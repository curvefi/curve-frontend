import { BigNumber } from 'bignumber.js'
import type { ChainId } from '@/dex/types/main.types'
import type { V2PoolDetails } from '@curvefi/prices-api/pools'
import { requireLib } from '@evm-ui/features/connect-wallet'
import { isLiteChain } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { PoolParams, PoolQuery } from '@evm-ui/queries/query-types'
import { curvePoolValidationSuite, curvePoolWithRpcValidationSuite } from '@evm-ui/queries/validation/pool-validation'
import { isValidAddress } from '@evm-ui/utils'
import { maybe, notFalsy } from '@primitives/objects.utils'
import { invalidatePoolPricesApi, usePoolPricesApi } from '@ui/features/pools/queries/pool-prices-api.query'
import { fallbackQ, mapQuery, q, type Range } from '@ui/features/queries/util'

type RewardOther = {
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
    pool.crvApr == null && pool.crvAprBoosted == null
      ? null
      : ([pool.crvApr ?? null, pool.crvAprBoosted ?? null] satisfies Range<number | null>),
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
  }: PoolQuery<ChainId>): Promise<{ other: RewardOther[]; crv: Range<number> | null } | null> => {
    const pool = requireLib('curveApi').getPool(poolAddress)
    if (!isValidAddress(pool.gauge.address)) return null

    const rewardsOnly = pool.rewardsOnly()
    const rewards = await pool.stats.rewardsApy(false)
    const crv = rewards.find(({ symbol }) => symbol === 'CRV')
    return {
      other: rewards
        .filter(({ symbol, apy }) => apy > 0 && ((!rewardsOnly && chainId !== 8453) || symbol !== 'CRV'))
        .map(reward => ({ ...reward, decimals: null, name: null, tokenPrice: null })),
      // Only rewards-only gauges use this request as their CRV APR source.
      crv: rewardsOnly && crv && !Number.isNaN(crv.apy) ? [crv.apy, crv.apy] : null,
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
    if (!isValidAddress(pool.gauge.address) || pool.rewardsOnly()) return null
    const apy = await pool.stats.tokenApy(false)
    return apy.some(Number.isNaN) ? null : apy
  },
  validationSuite: curvePoolWithRpcValidationSuite,
})

export const invalidatePoolRewardsApy = (params: PoolParams<ChainId>) =>
  Promise.all(
    [invalidatePoolBaseApy, invalidatePoolRewardTokensApy, invalidatePoolTokenApy, invalidatePoolPricesApi].map(
      invalidate => invalidate(params),
    ),
  )

const useApiRewardsApy = (params: PoolParams<ChainId>) =>
  mapQuery(usePoolPricesApi(params, params.chainId != null && !isLiteChain(params.chainId)), poolPricesApiRewardsApy)

export const usePoolCrvApy = (params: PoolParams<ChainId>) =>
  fallbackQ(
    q(usePoolTokenApy(params)),
    mapQuery(usePoolRewardTokensApy(params), m => m?.crv ?? null),
    mapQuery(useApiRewardsApy(params), m => m.crv),
  )

export const usePoolRewardsApy = (params: PoolParams<ChainId>) => {
  const api = useApiRewardsApy(params)
  const rewards = usePoolRewardTokensApy(params)
  return {
    base: fallbackQ(
      q(usePoolBaseApy(params)),
      mapQuery(api, m => m.base),
    ),
    other: fallbackQ(
      mapQuery(rewards, m => m?.other ?? null),
      mapQuery(api, m => m.other),
    ),
    crv: fallbackQ(
      q(usePoolTokenApy(params)),
      mapQuery(rewards, m => m?.crv ?? null),
      mapQuery(api, m => m.crv),
    ),
  }
}
