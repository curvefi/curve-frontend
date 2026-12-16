import type { EquityLeverage } from '@/llamalend/hooks/useEquityLeverage'
import { isPositionLeveraged } from '@/llamalend/llama.utils'
import { calculateLeverageCollateral } from '@/llamalend/widgets/action-card/info-actions.helpers'
import type { LoanActionInfoListProps } from '@/llamalend/widgets/action-card/LoanActionInfoList'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { combineQueryState } from '@ui/features/queries/combine'
import { mapQuery, q, type Query, type QueryProp } from '@ui/features/queries/util'
import { decimalSum } from '@ui/lib/decimal'

type LeverageInfoFieldsOptions = {
  showLeverageDetails: boolean | undefined
  collateralLeverage: Query<Decimal | null>
  prevCollateralLeverage: Query<Decimal | null>
  isEquityLeverageFlag: boolean
  equityLeverage: EquityLeverage
  prevCollateral: QueryProp<Decimal | null>
  leverageTotalCollateral: QueryProp<Decimal | null>
  collateralDelta?: Decimal // only used when leverage is disabled, otherwise `leverageTotalCollateral` is used
}

const getLeverageTotals = ({ prevCollateral, leverageTotalCollateral }: LeverageInfoFieldsOptions) => ({
  showLeverageDetails: true,
  prevLeverageTotalCollateral: prevCollateral,
  leverageTotalCollateral,
})

const getCollateralFields = ({ prevCollateral, collateralDelta }: LeverageInfoFieldsOptions) => ({
  prevCollateral,
  collateral: mapQuery(prevCollateral, prev => maybes([prev, collateralDelta], decimalSum)),
})

const getEquityLeverageFields = (options: LeverageInfoFieldsOptions) => {
  const {
    showLeverageDetails,
    equityLeverage: { isZapLeveraged, current, future },
  } = options
  return showLeverageDetails || isZapLeveraged.data
    ? { ...getLeverageTotals(options), ...(isZapLeveraged.data && { leverage: future, prevLeverage: current }) }
    : getCollateralFields(options)
}

/** @deprecated Collateral leverage, replaced by the equity leverage */
const getCollateralLeverageFields = (options: LeverageInfoFieldsOptions) => {
  const { showLeverageDetails, collateralLeverage, prevCollateralLeverage, prevCollateral, leverageTotalCollateral } =
    options
  return showLeverageDetails || isPositionLeveraged(prevCollateralLeverage.data)
    ? {
        ...getLeverageTotals(options),
        leverage: q(collateralLeverage),
        prevLeverage: q(prevCollateralLeverage),
        collateralLeverage: q(collateralLeverage),
        prevCollateralLeverage: q(prevCollateralLeverage),
        prevLeverageCollateral: {
          data: calculateLeverageCollateral(prevCollateral.data, prevCollateralLeverage.data),
          ...combineQueryState(prevCollateral, prevCollateralLeverage),
        },
        leverageCollateral: {
          data: calculateLeverageCollateral(leverageTotalCollateral.data, collateralLeverage.data),
          ...combineQueryState(leverageTotalCollateral, collateralLeverage),
        },
      }
    : getCollateralFields(options)
}

export const getLeverageInfoFields = (options: LeverageInfoFieldsOptions) =>
  (options.isEquityLeverageFlag
    ? getEquityLeverageFields(options)
    : getCollateralLeverageFields(options)) satisfies Partial<LoanActionInfoListProps>
