import { formatNumber } from '@primitives/number.utils'
import { t } from '@ui/lib/i18n'
import type { PoolParameter } from './types'

export const CRYPTOSWAP_PARAMETERS: PoolParameter[] = [
  {
    name: 'amplification',
    label: t`Amplification (A)`,
    summaryLabel: 'A',
    format: 'pool.parameter',
    helperText: (_, ranges) =>
      t`Range ${formatNumber(ranges.amplification.min, 'pool.parameter')} to ${formatNumber(ranges.amplification.max, 'pool.parameter')}`,
  },
  {
    name: 'gamma',
    label: t`Gamma`,
    format: 'pool.parameter',
    helperText: () => t`Controls how concentrated liquidity is near the price scale`,
  },
  {
    name: 'midFee',
    label: t`Mid fee`,
    format: 'percent.value',
    unit: '%',
    helperText: () => t`Swap fee when the pool is balanced`,
  },
  {
    name: 'outFee',
    label: t`Out fee`,
    format: 'percent.value',
    unit: '%',
    helperText: () => t`Swap fee when the pool is imbalanced; at least the mid fee`,
  },
  {
    name: 'allowedExtraProfit',
    label: t`Allowed extra profit`,
    format: 'pool.parameter',
    advanced: true,
    helperText: () => t`Profit retained before rebalancing`,
  },
  {
    name: 'feeGamma',
    label: t`Fee gamma`,
    format: 'pool.parameter',
    advanced: true,
    helperText: () => t`Controls how fees change with imbalance`,
  },
  {
    name: 'adjustmentStep',
    label: t`Adjustment step`,
    format: 'pool.parameter',
    advanced: true,
    helperText: () => t`Price scale adjustment size`,
  },
  {
    name: 'movingAverageHalfTime',
    label: t`Moving average half-life`,
    format: 'duration.seconds',
    unit: 's',
    advanced: true,
    helperText: () => t`Time for the influence of an observed price to halve`,
  },
]

export const FXSWAP_PARAMETERS: PoolParameter[] = CRYPTOSWAP_PARAMETERS.map(parameter => {
  switch (parameter.name) {
    case 'amplification':
      return {
        ...parameter,
        displayScale: '10000',
        helperText: (_, ranges) => t`Range ${ranges.amplification.min / 10000} to ${ranges.amplification.max / 10000}`,
      }
    case 'allowedExtraProfit':
      return {
        ...parameter,
        label: t`Allowed extra profit / min adjustment step`,
        helperText: () => t`Profit retained before rebalancing; minimum adjustment step for FXSwap V3`,
      }
    case 'adjustmentStep':
      return {
        ...parameter,
        label: t`Adjustment step / max adjustment step`,
        helperText: () => t`Price scale adjustment size; maximum adjustment step for FXSwap V3`,
      }
    default:
      return parameter
  }
})
