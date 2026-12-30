import { getBandCount } from '@/llamalend/health.utils'
import { useUserBands } from '@/llamalend/queries/user/user-bands.query'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import {
  TooltipDescription,
  TooltipFooter,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipWrapper,
} from '@ui/components/TooltipComponents'
import type { QueryProp, Range } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

export const DISTANCE_TO_RANGE_TITLE = t`Distance to range`

type DistanceToRangeRowsProps = {
  userPrices: QueryProp<Range<Decimal> | null>
  params: UserMarketParams
  priceUnit: string
}

const FULL_LIQUIDATION_NOTE = t`Full liquidation depends on the liquidation buffer, not on the bottom of the range.`

const DistanceToRangeRows = ({ userPrices: { data: rangePrices }, params, priceUnit }: DistanceToRangeRowsProps) => {
  const { data: bands } = useUserBands(params)
  const [bottom, top] = rangePrices ?? []
  const formatPrice = (price: Decimal | undefined) =>
    maybe(price, price => `${formatNumber(price, 'token.precise')} ${priceUnit}`) ?? UNAVAILABLE_NOTATION
  return (
    <TooltipItems secondary>
      <TooltipItem title={t`Top of range`} variant="independent">
        {formatPrice(top)}
      </TooltipItem>
      <TooltipItem title={t`Bottom of range`} variant="independent">
        {formatPrice(bottom)}
      </TooltipItem>
      <TooltipItem title={t`Bands`} variant="independent">
        {maybe(bands, bands => `${getBandCount(bands)} (${bands.join(t` to `)})`) ?? UNAVAILABLE_NOTATION}
      </TooltipItem>
    </TooltipItems>
  )
}

const DistanceToRangeDescription = () => (
  <TooltipDescription
    text={t`Oracle price change needed to reach your liquidation range: negative above it, positive below it. Inside the range it shows "In range".`}
  />
)

/** The definition, then the range rows when the position is given */
export const DistanceToRangeTooltipContent = ({ rows }: { rows?: DistanceToRangeRowsProps }) => (
  <TooltipWrapper>
    <DistanceToRangeDescription />
    <TooltipFormula
      formula={t`Distance = (p↑ − p) ÷ p above, (p↓ − p) ÷ p below`}
      terms={[
        { symbol: 'p', label: t`oracle price` },
        { symbol: 'p↑, p↓', label: t`top, bottom of your range` },
      ]}
    />
    {rows && <DistanceToRangeRows {...rows} />}
    <TooltipFooter>{FULL_LIQUIDATION_NOTE}</TooltipFooter>
  </TooltipWrapper>
)

export const distanceToRangeTooltip = (rows?: DistanceToRangeRowsProps) => ({
  title: DISTANCE_TO_RANGE_TITLE,
  body: <DistanceToRangeTooltipContent rows={rows} />,
})

/** A table cell explains itself with its own values: the formula stays in the column header */
export const distanceToRangeCellTooltip = () => ({
  title: DISTANCE_TO_RANGE_TITLE,
  body: (
    <TooltipWrapper>
      <DistanceToRangeDescription />
      <TooltipFooter>{FULL_LIQUIDATION_NOTE}</TooltipFooter>
    </TooltipWrapper>
  ),
})
