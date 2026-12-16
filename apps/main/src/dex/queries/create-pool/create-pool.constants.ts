import type { NetworkConfig } from '@/dex/types/main.types'
import { notFalsy, type Nullish } from '@primitives/objects.utils'
import type { PoolType } from '@ui/features/create-pool/types'
import { SECONDS_PER_MINUTE, SECONDS_PER_WEEK } from '@ui/lib/time'

export const STABLE_NG_IMPLEMENTATION_INDEX = 0
export const METAPOOL_NEW_TOKEN_COUNT = 1
export const TWOCRYPTO_TOKEN_COUNT = 2
export const TRICRYPTO_TOKEN_COUNT = 3

export const POOL_TOKEN_COUNTS = {
  stableswap: [2, 3, 4, 5, 6, 7, 8],
  cryptoswap: [TWOCRYPTO_TOKEN_COUNT, TRICRYPTO_TOKEN_COUNT],
  fxswap: [TWOCRYPTO_TOKEN_COUNT],
}

export const MIN_POOL_TOKENS = Math.min(...POOL_TOKEN_COUNTS.stableswap)
export const MAX_POOL_TOKENS = Math.max(...POOL_TOKEN_COUNTS.stableswap)
export const METAPOOL_TOKEN_COUNT = METAPOOL_NEW_TOKEN_COUNT + 1

export const getSupportedTokenCounts = (network: NetworkConfig | undefined): Record<PoolType, number[]> => ({
  stableswap: network?.stableswapFactory ? POOL_TOKEN_COUNTS.stableswap : [],
  cryptoswap: notFalsy(
    network?.twocryptoFactory && TWOCRYPTO_TOKEN_COUNT,
    network?.tricryptoFactory && TRICRYPTO_TOKEN_COUNT,
  ),
  fxswap: network?.fxswapFactory && network.twocryptoFactory ? POOL_TOKEN_COUNTS.fxswap : [],
})

export const isTriCrypto = (type: PoolType | Nullish, count: number | undefined) =>
  type === 'cryptoswap' && count === TRICRYPTO_TOKEN_COUNT

// SDK deployment limits; the legacy form's suggested ranges are narrower.
export const STABLE_NG_LIMITS = {
  nameMaxBytes: 32,
  symbolMaxBytes: 10,
  amplification: { min: 1, max: 999_999 },
  fee: { min: 0, max: 1 },
  feeMultiplier: { min: 1 },
  maxDynamicFee: 50,
  priceOracleAveragingWindow: { min: 1, max: Number.MAX_SAFE_INTEGER },
}

export const TWOCRYPTO_LIMITS = {
  nameMaxBytes: 32,
  symbolMaxBytes: 10,
  amplification: { min: 4000, max: 4_000_000_000 },
  gamma: { min: '0.00000001', max: '0.199' },
  midFee: { min: '0.005', max: 100 },
  outFee: { max: 100 },
  allowedExtraProfit: { min: 0, max: '0.01' },
  feeGamma: { min: 0, max: 1 },
  adjustmentStep: { min: 0, max: 1 },
  minMovingAverageHalfTime: 1,
  // Applied after converting the half-life to the time constant for TwoCrypto.
  maxMovingAverageTime: SECONDS_PER_WEEK,
  initialPrice: { min: '0.000000000001', max: '1000000000000' },
}

export const FXSWAP_A_SCALE = 10_000
export const FXSWAP_LIMITS = {
  ...TWOCRYPTO_LIMITS,
  amplification: {
    min: TWOCRYPTO_LIMITS.amplification.min / FXSWAP_A_SCALE,
    max: TWOCRYPTO_LIMITS.amplification.max / FXSWAP_A_SCALE,
  },
}

export const TRICRYPTO_LIMITS = {
  ...TWOCRYPTO_LIMITS,
  nameMaxBytes: 64,
  symbolMaxBytes: 32,
  amplification: { min: 2700, max: 270_000_000 },
  gamma: { ...TWOCRYPTO_LIMITS.gamma, max: '0.05' },
  midFee: { ...TWOCRYPTO_LIMITS.midFee, min: 0 },
  allowedExtraProfit: { min: 0, max: 1 },
  minMovingAverageHalfTime: SECONDS_PER_MINUTE,
}

export const getCryptoLimits = (type: PoolType | Nullish, count: number | undefined) =>
  type === 'fxswap' ? FXSWAP_LIMITS : isTriCrypto(type, count) ? TRICRYPTO_LIMITS : TWOCRYPTO_LIMITS

export const getPoolLimits = (type: PoolType | Nullish, count: number | undefined) =>
  !type || type === 'stableswap' ? STABLE_NG_LIMITS : getCryptoLimits(type, count)
