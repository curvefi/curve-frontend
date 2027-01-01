import { useUserBands } from '@/llamalend/queries/user/user-bands.query'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { TooltipItem, TooltipItems, TooltipWrapper, TooltipDescription } from '@ui/components/TooltipComponents'
import type { QueryProp, Range } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

type LegacyLiquidationThresholdTooltipContentProps = {
  userPrices: QueryProp<Range<Decimal> | null>
  rangeToLiquidation: QueryProp<Decimal | null>
  params: UserMarketParams
  priceUnit: string
}

export const LegacyLiquidationThresholdTooltipContent = ({
  userPrices: { data: liquidationRange },
  rangeToLiquidation: { data: rangeToLiquidation },
  params,
  priceUnit,
}: LegacyLiquidationThresholdTooltipContentProps) => {
  const { data: bandRange } = useUserBands(params)
  return (
    <TooltipWrapper>
      <TooltipDescription
        text={[
          t`The price at which your position enters the liquidation range  and your collateral starts to be eroded by LLAMMA.`,
          t`The distance to LT indicates how much the current price can drop before reaching the LT.`,
        ].join(' ')}
      />
      <TooltipItems secondary>
        <TooltipItem title={t`Distance to LT`} variant="independent">
          {rangeToLiquidation != null ? formatNumber(rangeToLiquidation, 'percent.value') : UNAVAILABLE_NOTATION}
        </TooltipItem>
        <TooltipItem title={t`Liquidation range`} variant="independent">
          {liquidationRange
            ? `${liquidationRange.map(price => formatNumber(price, 'token.amount')).join(' to ')} ${priceUnit}`
            : UNAVAILABLE_NOTATION}
        </TooltipItem>
        <TooltipItem title={t`Amount of bands`} variant="independent">
          {bandRange ? formatNumber(Math.abs(bandRange[0] - bandRange[1]), 'token.amount') : UNAVAILABLE_NOTATION}
        </TooltipItem>
        <TooltipItem title={t`Band range`} variant="independent">
          {bandRange ? `${bandRange[0]} to ${bandRange[1]}` : UNAVAILABLE_NOTATION}
        </TooltipItem>
      </TooltipItems>
    </TooltipWrapper>
  )
}
