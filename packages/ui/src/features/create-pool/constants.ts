import { formatNumber } from '@primitives/number.utils'
import { t } from '@ui/lib/i18n'
import { isTwoCryptoV3, TWOCRYPTO_TOKEN_COUNT } from './create-pool.utils'
import { CryptoswapPreview } from './CryptoswapPreview'
import { CRYPTOSWAP_PARAMETERS, FXSWAP_PARAMETERS, TWOCRYPTO_PARAMETERS } from './parameters'
import { CRYPTOSWAP_PRESETS, FXSWAP_PRESETS, V3_ADJUSTMENT_STEPS } from './presets'
import { StableswapPricePreview } from './StableswapPricePreview'
import type { PoolParameter, PoolType, PoolTypeOption } from './types'

export const CREATE_POOL_SECTIONS = [
  { value: 'tokens', label: t`Tokens` },
  { value: 'pool-type', label: t`Pool type` },
  { value: 'parameters', label: t`Parameters` },
  { value: 'liquidity', label: t`Initial liquidity` },
  { value: 'name', label: t`Name and symbol` },
] as const

export type CreatePoolSection = (typeof CREATE_POOL_SECTIONS)[number]['value']

// shown before the user chose a pool type
export const EMPTY_POOL_PARAMETERS: PoolParameter[] = [
  {
    name: 'amplification',
    format: 'pool.parameter',
    label: t`Amplification (A)`,
    summaryLabel: 'A',
    helperText: (_, ranges) =>
      t`Range ${formatNumber(ranges.amplification.min, 'pool.parameter')} to ${formatNumber(ranges.amplification.max, 'pool.parameter')}`,
  },
  {
    name: 'fee',
    format: 'percent.value',
    label: t`Swap fee`,
    unit: '%',
    helperText: (_, ranges) => t`Range ${ranges.fee.min}% to ${ranges.fee.max}%`,
  },
]

export const POOL_TYPES = {
  stableswap: {
    id: 'stableswap',
    label: 'Stableswap',
    description: t`Pegged assets, such as USDC/USDT. Trades near 1:1 with low slippage.`,
    defaultPreset: 'stablecoin',
    requiresInitialPrices: false,
    presets: [
      {
        id: 'stablecoin',
        label: t`Stablecoin`,
        values: { amplification: '1000', fee: '0.01', feeMultiplier: '10', priceOracleAveragingWindow: '866' },
      },
      {
        id: 'yield-bearing',
        label: t`Yield-bearing`,
        values: { amplification: '200', fee: '0.01', feeMultiplier: '5', priceOracleAveragingWindow: '866' },
      },
    ],
    getParameters: () => [
      ...EMPTY_POOL_PARAMETERS,
      {
        name: 'feeMultiplier',
        advanced: true,
        format: 'multiplier',
        label: t`Offpeg fee multiplier`,
        unit: '×',
        helperText: values =>
          t`Raises the fee up to ${formatNumber(values.feeMultiplier, 'multiplier')} when the pool is imbalanced`,
      },
      {
        name: 'priceOracleAveragingWindow',
        format: 'duration.seconds',
        label: t`Moving average time`,
        unit: 's',
        advanced: true,
        helperText: () => t`Smooths the price oracle`,
      },
    ],
    CurvePreview: StableswapPricePreview,
  },
  cryptoswap: {
    id: 'cryptoswap',
    requiresInitialPrices: true,
    label: 'Cryptoswap',
    description: t`Assets whose prices move apart, such as BTC/USD. Liquidity re-centres on the price.`,
    defaultPreset: 'crypto',
    presets: CRYPTOSWAP_PRESETS,
    getParameters: tokenCount => (tokenCount === TWOCRYPTO_TOKEN_COUNT ? TWOCRYPTO_PARAMETERS : CRYPTOSWAP_PARAMETERS),
    CurvePreview: CryptoswapPreview,
  },
  fxswap: {
    id: 'fxswap',
    requiresInitialPrices: true,
    label: 'FXSwap',
    description: t`Currency pairs that drift slowly, such as EUR/USD.`,
    defaultPreset: 'fxswap-v3',
    presets: FXSWAP_PRESETS,
    getParameters: () => FXSWAP_PARAMETERS,
  },
} satisfies Record<PoolType, Omit<PoolTypeOption, 'disabled'>>

export const getPoolTypes = (
  types: readonly PoolTypeOption[],
  { tokenCount, implementationIndex }: { tokenCount: number; implementationIndex?: number | string },
) =>
  types.map(type =>
    type.id === 'cryptoswap' && tokenCount === TWOCRYPTO_TOKEN_COUNT
      ? isTwoCryptoV3(tokenCount, implementationIndex)
        ? {
            ...type,
            presets: type.presets.map(preset => ({ ...preset, values: { ...preset.values, ...V3_ADJUSTMENT_STEPS } })),
          }
        : { ...type, getParameters: () => CRYPTOSWAP_PARAMETERS }
      : type,
  )
