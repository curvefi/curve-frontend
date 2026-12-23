import type { PoolPreset } from '@ui/features/create-pool/types'
import { t } from '@ui/lib/i18n'

export const ADJUSTMENT_STEP_DEFAULTS = { allowedExtraProfit: '0.000000000001', adjustmentStep: '0.005' } as const

export const TWOCRYPTO_PRESETS: PoolPreset[] = [
  {
    id: 'crypto',
    label: t`Crypto`,
    values: {
      amplification: '400000',
      gamma: '0.000145',
      midFee: '0.26',
      outFee: '0.45',
      allowedExtraProfit: '0.000002',
      feeGamma: '0.00023',
      adjustmentStep: '0.000146',
      movingAverageHalfTime: '600',
    },
  },
  {
    id: 'low-volatility',
    label: t`Low volatility`,
    values: {
      amplification: '20000000',
      gamma: '0.001',
      midFee: '0.05',
      outFee: '0.45',
      allowedExtraProfit: '0.00000001',
      feeGamma: '0.005',
      adjustmentStep: '0.0000055',
      movingAverageHalfTime: '600',
    },
  },
  {
    id: 'staking',
    label: t`Liquid staking derivatives`,
    values: {
      amplification: '40000000',
      gamma: '0.002',
      midFee: '0.03',
      outFee: '0.45',
      allowedExtraProfit: '0.00000001',
      feeGamma: '0.3',
      adjustmentStep: '0.0000055',
      movingAverageHalfTime: '600',
    },
  },
  {
    id: 'restaking',
    label: t`Liquid restaking tokens`,
    values: {
      amplification: '20000000',
      gamma: '0.02',
      midFee: '0.005',
      outFee: '0.08',
      allowedExtraProfit: '0.00000001',
      feeGamma: '0.03',
      adjustmentStep: '0.0000055',
      movingAverageHalfTime: '600',
    },
  },
]

export const TRICRYPTO_PRESETS: PoolPreset[] = [
  {
    id: 'tricrypto',
    label: t`Tricrypto`,
    values: {
      amplification: '540000',
      gamma: '0.0000805',
      midFee: '0.01',
      outFee: '1.4',
      allowedExtraProfit: '0.0000000001',
      feeGamma: '0.0004',
      adjustmentStep: '0.0000001',
      movingAverageHalfTime: '600',
    },
  },
  {
    id: 'three-coin-volatile',
    label: t`Three coin volatile`,
    values: {
      amplification: '2700000',
      gamma: '0.0000013',
      midFee: '0.02999999',
      outFee: '0.8',
      allowedExtraProfit: '0.0000001',
      feeGamma: '0.00035',
      adjustmentStep: '0.0000001',
      movingAverageHalfTime: '600',
    },
  },
]

export const CRYPTOSWAP_PRESETS = [...TWOCRYPTO_PRESETS, ...TRICRYPTO_PRESETS]

// These are parameter presets, not factory implementation selectors.
export const FXSWAP_PRESETS: PoolPreset[] = [
  {
    id: 'fxswap-v3',
    label: t`FXSwap V3`,
    values: {
      amplification: '25',
      gamma: '0.0001',
      midFee: '0.01',
      outFee: '0.30',
      feeGamma: '0.05',
      ...ADJUSTMENT_STEP_DEFAULTS,
      movingAverageHalfTime: '600',
    },
  },
  {
    id: 'fxswap-v1-v2',
    label: t`FXSwap V1 & V2`,
    values: {
      amplification: '10',
      gamma: '0.0001',
      midFee: '0.25',
      outFee: '0.50',
      allowedExtraProfit: '0.000000000001',
      feeGamma: '0.001',
      adjustmentStep: '0.005',
      movingAverageHalfTime: '600',
    },
  },
]
