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

export const MIN_STEP_HELP = t`The calculated step must exceed this threshold for the price scale to move.`
export const MAX_STEP_HELP = t`Caps each adjustment. Equal minimum and maximum steps disable price scale movement.`

const TWOCRYPTO_OVERRIDES: Partial<Record<PoolParameter['name'], Pick<PoolParameter, 'label' | 'helperText'>>> = {
  allowedExtraProfit: { label: t`Min adjustment step`, helperText: () => MIN_STEP_HELP },
  adjustmentStep: { label: t`Max adjustment step`, helperText: () => MAX_STEP_HELP },
}

export const TWOCRYPTO_PARAMETERS: PoolParameter[] = CRYPTOSWAP_PARAMETERS.map(parameter => ({
  ...parameter,
  ...TWOCRYPTO_OVERRIDES[parameter.name],
}))

const FXSWAP_OVERRIDES: Partial<Record<PoolParameter['name'], Pick<PoolParameter, 'label' | 'helperText'>>> = {
  allowedExtraProfit: {
    label: t`Allowed extra profit / min adjustment step`,
    helperText: () => t`Profit retained before rebalancing; minimum adjustment step for FXSwap V3`,
  },
  adjustmentStep: {
    label: t`Adjustment step / max adjustment step`,
    helperText: () => t`Price scale adjustment size; maximum adjustment step for FXSwap V3`,
  },
}

export const FXSWAP_PARAMETERS: PoolParameter[] = CRYPTOSWAP_PARAMETERS.map(parameter => ({
  ...parameter,
  ...FXSWAP_OVERRIDES[parameter.name],
}))
