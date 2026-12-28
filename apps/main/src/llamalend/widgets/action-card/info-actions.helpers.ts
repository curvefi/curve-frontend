import { BigNumber } from 'bignumber.js'
import type { Amount, Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { type Nullish, notFalsy, maybes } from '@primitives/objects.utils'
import type { QueryProp } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { decimal } from '@ui/lib/decimal'

const { Spacing } = SizesAndSpaces

export const formatAmount = (value: Amount | Nullish, symbol?: string) =>
  value == null ? '-' : notFalsy(formatNumber(value, { abbreviate: true }), symbol).join(' ')

export const formatLeverage = (value: Amount | Nullish) =>
  value == null ? '-' : formatNumber(value, { abbreviate: false, decimals: 2, unit: 'multiplier' })

/** @deprecated Expects the collateral leverage. With the equity leverage it gives the debt in collateral, not the collateral bought with leverage. */
export const calculateLeverageCollateral = (
  totalCollateral: Decimal | Nullish,
  collateralLeverage: Decimal | Nullish,
) =>
  totalCollateral &&
  collateralLeverage &&
  (new BigNumber(collateralLeverage).isZero()
    ? '0' // when leverage is 0, e.g. full repay, the collateral needed is 0
    : decimal(new BigNumber(totalCollateral).minus(new BigNumber(totalCollateral).div(collateralLeverage))))

export const ACTION_INFO_GROUP_SX = { gap: Spacing.sm }

// Returns whether an action info should stay visible when its value differs from the reference value.
export const isQueryValueDifferent = (value: QueryProp<Decimal | null> | undefined, comparedValue: Decimal | Nullish) =>
  maybes([value?.data, comparedValue], (data, comparedValue) => !new BigNumber(data).isEqualTo(comparedValue))
