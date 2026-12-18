import { BigNumber } from 'bignumber.js'
import { TWOCRYPTO_TOKEN_COUNT, TWOCRYPTO_V3_LIMITS } from '@/dex/queries/create-pool/create-pool.constants'
import { DEFAULT_DECIMALS } from '@primitives/units.util'
import { MAX_STEP_HELP, MIN_STEP_HELP } from '@ui/features/create-pool/parameters'
import { ADJUSTMENT_STEP_DEFAULTS } from '@ui/features/create-pool/presets'
import type { Query } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import type { NgAssetType, SwapType } from './types'

export const CRYPTOSWAP = 'Cryptoswap'
export const STABLESWAP = 'Stableswap'
export const FXSWAP = 'FXSwap'
export const TOKEN_A = 'tokenA'
export const TOKEN_B = 'tokenB'
export const TOKEN_C = 'tokenC'
export const TOKEN_D = 'tokenD'
export const TOKEN_E = 'tokenE'
export const TOKEN_F = 'tokenF'
export const TOKEN_G = 'tokenG'
export const TOKEN_H = 'tokenH'

type PRESETS = Record<
  number,
  {
    name: string
    descriptionName: string
    description: string
    defaultParams: {
      stableSwapFee: string
      stableA: string
      maExpTime: string
      offpegFeeMultiplier: string
      midFee: string
      outFee: string
      cryptoA: string
      gamma: string
      allowedExtraProfit: string
      feeGamma: string
      adjustmentStep: string
      maHalfTime: string
    }
  }
>

export const ORACLE_DECIMALS = 18

export const NG_ASSET_TYPE: Record<string, NgAssetType> = { STANDARD: 0, ORACLE: 1, REBASING: 2, ERC4626: 3 }

const fillerParams = {
  stableSwapFee: '',
  stableA: '',
  maExpTime: '',
  offpegFeeMultiplier: '',
  midFee: '',
  outFee: '',
  cryptoA: '',
  gamma: '',
  allowedExtraProfit: '',
  feeGamma: '',
  adjustmentStep: '',
  maHalfTime: '',
}

const FXSWAP_V3_INDEX = 10

export const POOL_PRESETS: PRESETS = {
  // stableswap
  0: {
    name: 'Fiat Redeemable Stablecoins',
    descriptionName: t`Fiat Redeemable Stablecoins`,
    description: t`Suitable for stablecoins that are fiat-redeemable`,
    defaultParams: {
      ...fillerParams,
      stableSwapFee: '0.01',
      stableA: '1000',
      maExpTime: '600',
      offpegFeeMultiplier: '10',
    },
  },
  1: {
    name: 'Crypto Collateralized Stablecoins',
    descriptionName: t`Crypto Collateralized Stablecoins`,
    description: t`Suitable for stablecoins that are crypto-backed`,
    defaultParams: {
      ...fillerParams,
      stableSwapFee: '0.04',
      stableA: '100',
      maExpTime: '600',
      offpegFeeMultiplier: '20',
    },
  },
  2: {
    name: 'Liquid Restaking Tokens',
    descriptionName: t`Liquid Restaking Tokens`,
    description: t`Suitable for LRTs`,
    defaultParams: {
      ...fillerParams,
      stableSwapFee: '0.01',
      stableA: '500',
      maExpTime: '600',
      offpegFeeMultiplier: '10',
    },
  },
  // cryptoswap
  3: {
    name: 'Crypto',
    descriptionName: t`Crypto`,
    description: t`Suitable for most volatile pairs such as LDO <> ETH`,
    defaultParams: {
      ...fillerParams,
      midFee: '0.26',
      outFee: '0.45',
      cryptoA: '400000',
      gamma: '0.000145',
      allowedExtraProfit: '0.000002',
      feeGamma: '0.00023',
      adjustmentStep: '0.000146',
      maHalfTime: '600',
    },
  },
  4: {
    name: 'Low volatility',
    descriptionName: t`Low volatility`,
    description: t`Suitable for pairs with low relative volatility`,
    defaultParams: {
      ...fillerParams,
      midFee: '0.05',
      outFee: '0.45',
      cryptoA: '20000000',
      gamma: '0.001',
      allowedExtraProfit: '0.00000001',
      feeGamma: '0.005',
      adjustmentStep: '0.0000055',
      maHalfTime: '600',
    },
  },
  5: {
    name: 'Liquid Staking Derivatives',
    descriptionName: t`Liquid Staking Derivatives`,
    description: t`Suitable for liquid staking derivatives soft-pegged to its underlying asset.`,
    defaultParams: {
      ...fillerParams,
      midFee: '0.03',
      outFee: '0.45',
      cryptoA: '40000000',
      gamma: '0.002',
      allowedExtraProfit: '0.00000001',
      feeGamma: '0.3',
      adjustmentStep: '0.0000055',
      maHalfTime: '600',
    },
  },
  6: {
    name: 'Liquid Restaking Tokens',
    descriptionName: t`Liquid Restaking Tokens`,
    description: t`Suitable for LRTs`,
    defaultParams: {
      ...fillerParams,
      midFee: '0.005',
      outFee: '0.08',
      cryptoA: '20000000',
      gamma: '0.02',
      allowedExtraProfit: '0.00000001',
      feeGamma: '0.03',
      adjustmentStep: '0.0000055',
      maHalfTime: '600',
    },
  },
  // tricrypto
  7: {
    name: 'Tricrypto',
    descriptionName: t`Tricrypto`,
    description: t`Suitable for USD stablecoin <> BTC stablecoin <> ETH.`,
    defaultParams: {
      ...fillerParams,
      midFee: '0.01',
      outFee: '1.4',
      cryptoA: '540000',
      gamma: '0.0000805',
      allowedExtraProfit: '0.0000000001',
      feeGamma: '0.0004',
      adjustmentStep: '0.0000001',
      maHalfTime: '600',
    },
  },
  8: {
    name: 'Three Coin Volatile',
    descriptionName: t`Three Coin Volatile`,
    description: t`Suitable for volatile tokens paired against ETH and USD stablecoins`,
    defaultParams: {
      ...fillerParams,
      midFee: '0.02999999',
      outFee: '0.8',
      cryptoA: '2700000',
      gamma: '0.0000013',
      allowedExtraProfit: '0.0000001',
      feeGamma: '0.00035',
      adjustmentStep: '0.0000001',
      maHalfTime: '600',
    },
  },
  // fxswap
  9: {
    name: 'FXSwap V1 & V2',
    descriptionName: t`FXSwap V1 & V2`,
    description: t`Suitable for forex tokens with low volatility`,
    defaultParams: {
      ...fillerParams,
      midFee: '0.25', // 25/10_000 * 10**10 (25 bps)
      outFee: '0.50', // 50/10_000 * 10**10 (50 bps)
      cryptoA: '100000', // native A (UI displays A / 10000)
      gamma: '0.0001', // 10**14 (irrelevant for fx pools)
      allowedExtraProfit: '0.000000000001', // 1e-12 * 10**18
      feeGamma: '0.001', // 0.001 * 1e18
      adjustmentStep: '0.005', // 0.5/100*10**18
      maHalfTime: '600', // 866 * 0.693 (half life in seconds)
    },
  },
  [FXSWAP_V3_INDEX]: {
    name: 'FXSwap V3',
    descriptionName: t`FXSwap V3`,
    description: t`Suitable for forex tokens with low volatility`,
    defaultParams: {
      ...fillerParams,
      midFee: '0.01', // 1/10_000 * 10**10 (1 bps)
      outFee: '0.30', // 30/10_000 * 10**10 (30 bps)
      cryptoA: '250000', // native A (UI displays A / 10000)
      gamma: '0.0001', // 10**14 (irrelevant for fx pools)
      feeGamma: '0.05', // 0.05 * 1e18
      ...ADJUSTMENT_STEP_DEFAULTS,
      maHalfTime: '600', // 866 * 0.693 (half life in seconds)
    },
  },
}

// MIN-MAX PARAMS

export const stableswapMinMaxParameters = (swapFee: number) => ({
  swapFee: { min: 0, max: 1 },
  a: { min: 1, max: 20000 },
  maExpTime: { min: 60, max: 3600 },
  offpegFeeMultiplier: {
    min: 0,
    max:
      swapFee === 0
        ? Infinity // Zero fees impose no fee-based limit; preserve the selected multiplier.
        : new BigNumber(5)
            .multipliedBy(new BigNumber(10).pow(19))
            .dividedBy(new BigNumber(swapFee).multipliedBy(new BigNumber(10).pow(8)))
            .dividedBy(new BigNumber(10).pow(10))
            .toNumber(), // (5 * 10 ** 19) / (swapFee * 10 ** 8) / 10 ** 10
  },
  initialPrice: { min: 0.000000000001, max: 1000000000000 },
})

export const TRICRYPTO_MIN_MAX_PARAMETERS = {
  midFee: { min: 0.005, max: 3 },
  outFee: {
    // min: midFee
    max: 3,
  },
  a: { min: (2 ** 2 * 10000) / 10, max: 2 ** 2 * 1000 * 100000 },
  gamma: { min: 10 ** 10 / 1e18, max: (5 * 10 ** 16) / 1e18 },
  allowedExtraProfit: { min: 0, max: 0.01 },
  feeGamma: { min: 0, max: 1 },
  adjustmentStep: { min: 0, max: 1 },
  maHalfTime: { min: 60, max: 7 * 86400 },
}

const LEGACY_TWOCRYPTO_MIN_MAX_PARAMETERS = {
  midFee: { min: 0.005, max: 3 },
  outFee: {
    // min: midFee
    max: 3,
  },
  a: { min: (2 ** 2 * 10000) / 10, max: 2 ** 2 * 1000 * 10000 },
  gamma: { min: 10 ** 10 / 1e18, max: (199 * 10 ** 15) / 1e18 },
  allowedExtraProfit: { min: 0, max: 0.01 },
  feeGamma: { min: 0, max: 1 },
  adjustmentStep: { min: 0, max: 1 },
  maHalfTime: { min: 60, max: 7 * 86400 },
}

const MIN_POSITIVE_UNIT = 10 ** -DEFAULT_DECIMALS

export const TWOCRYPTO_MIN_MAX_PARAMETERS = {
  ...LEGACY_TWOCRYPTO_MIN_MAX_PARAMETERS,
  midFee: { min: +TWOCRYPTO_V3_LIMITS.midFee.min, max: +TWOCRYPTO_V3_LIMITS.midFee.max },
  outFee: { max: +TWOCRYPTO_V3_LIMITS.outFee.max },
  allowedExtraProfit: TWOCRYPTO_V3_LIMITS.allowedExtraProfit,
  feeGamma: { ...TWOCRYPTO_V3_LIMITS.feeGamma, min: MIN_POSITIVE_UNIT },
  adjustmentStep: { ...TWOCRYPTO_V3_LIMITS.adjustmentStep, min: MIN_POSITIVE_UNIT },
  maHalfTime: { min: TWOCRYPTO_V3_LIMITS.minMovingAverageHalfTime, max: TWOCRYPTO_V3_LIMITS.maxMovingAverageTime },
}

export const getPresetParams = (index: number, isV3: boolean | undefined) => {
  const params = POOL_PRESETS[index]?.defaultParams
  return isV3 ? { ...params, ...ADJUSTMENT_STEP_DEFAULTS } : params
}

export const isTwoCryptoPool = (swapType: SwapType, tokenCount: number) =>
  swapType === CRYPTOSWAP && tokenCount === TWOCRYPTO_TOKEN_COUNT

export const getCryptoParameterConfig = (
  swapType: SwapType,
  tokenCount: number,
  preset: number | null,
  blueprint: Query<boolean>,
) => {
  const isTwoCrypto = isTwoCryptoPool(swapType, tokenCount)
  const isV3 = isTwoCrypto && blueprint.data
  return {
    isV3,
    limits: isV3
      ? TWOCRYPTO_MIN_MAX_PARAMETERS
      : isTwoCrypto || swapType === FXSWAP
        ? LEGACY_TWOCRYPTO_MIN_MAX_PARAMETERS
        : TRICRYPTO_MIN_MAX_PARAMETERS,
    ...(isV3 || preset === FXSWAP_V3_INDEX
      ? {
          allowedExtraProfitLabel: t`Min adjustment step`,
          adjustmentStepLabel: t`Max adjustment step`,
          minStepHelp: MIN_STEP_HELP,
          maxStepHelp: MAX_STEP_HELP,
        }
      : {
          allowedExtraProfitLabel: t`Allowed Extra Profit`,
          adjustmentStepLabel: t`Adjustment Step`,
          minStepHelp: undefined,
          maxStepHelp: undefined,
        }),
    irrelevancyLabel: preset === FXSWAP_V3_INDEX ? ` (${t`irrelevant for FXSwap V3`})` : '',
  }
}

// FXSwap A is stored in native contract units.
// UI should display human-readable value by dividing by 10_000.
export const FXSWAP_A_CONFIG = {
  // Allowed user-facing A range shown in the UI.
  min: 2,
  max: 10000,
  // FXSwap contract precision scale.
  scale: 10000,
} as const

export const parseCryptoA = (value: string | number, swapType: SwapType) =>
  swapType === FXSWAP && value !== ''
    ? new BigNumber(value).multipliedBy(FXSWAP_A_CONFIG.scale).toFixed()
    : value.toString()

export const formatCryptoA = (value: string | number, swapType: SwapType) =>
  swapType === FXSWAP && value !== ''
    ? new BigNumber(value).dividedBy(FXSWAP_A_CONFIG.scale).toString()
    : value.toString()
