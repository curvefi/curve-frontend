import type { EquityLeverage } from '@/llamalend/hooks/useEquityLeverage'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe, type Nullish } from '@primitives/objects.utils'
import {
  TooltipDescription,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipWrapper,
} from '@ui/components/TooltipComponents'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

export const LEVERAGE_TITLE = t`Leverage`

const UNTRACKED_LEVERAGE_NOTICE = t`This market has no leverage history, so leverage isn't shown.`

/**
 * A position opened without leverage would show a wrong opening leverage, so it only shows when the position's first
 * action is a recorded leverage zap.
 * There is no loading state: it comes from the same collateral events query as the leverage, so the card metric and the
 * table cell only render once that query has loaded.
 */
const getOpeningLeverageNotice = ({ data, error }: QueryProp<Decimal | null>, isZapLeveraged: boolean | Nullish) =>
  isZapLeveraged === null
    ? UNTRACKED_LEVERAGE_NOTICE
    : isZapLeveraged === false
      ? t`Leverage is shown only for positions that used a leverage action.`
      : error
        ? t`Could not load the opening leverage: ${error.message}`
        : data
          ? undefined
          : t`Opening leverage is known only when the position was opened with a leverage action.`

type OpeningLeverageProps = { openingLeverage: QueryProp<Decimal | null>; isZapLeveraged: boolean | Nullish }

/** The leverage the position opened at, or why it is unknown */
const OpeningLeverage = ({ openingLeverage, isZapLeveraged }: OpeningLeverageProps) =>
  maybe(getOpeningLeverageNotice(openingLeverage, isZapLeveraged), notice => <TooltipDescription text={notice} />) ?? (
    <TooltipItems secondary>
      <TooltipItem title={t`Opened at`}>{formatNumber(openingLeverage.data, 'multiplier')}</TooltipItem>
    </TooltipItems>
  )

const LeverageDescription = () => (
  <TooltipDescription
    text={t`Exposure to the collateral token per unit of equity. It rises as the oracle price falls, until soft liquidation converts the collateral.`}
  />
)

export const LeverageTooltipContent = ({
  equityLeverage,
}: {
  equityLeverage?: Pick<EquityLeverage, 'isZapLeveraged' | 'opening'>
}) => (
  <TooltipWrapper>
    <LeverageDescription />
    <TooltipFormula
      formula={t`Leverage = C ÷ E`}
      terms={[
        { symbol: 'C', label: t`collateral tokens × oracle price` },
        { symbol: 'E', label: t`equity` },
      ]}
    />
    {equityLeverage && (
      <OpeningLeverage openingLeverage={equityLeverage.opening} isZapLeveraged={equityLeverage.isZapLeveraged.data} />
    )}
  </TooltipWrapper>
)

export const leverageTooltip = (equityLeverage?: Pick<EquityLeverage, 'isZapLeveraged' | 'opening'>) => ({
  title: LEVERAGE_TITLE,
  body: <LeverageTooltipContent equityLeverage={equityLeverage} />,
})

/** A table cell explains itself with its own values: the formula stays in the column header */
export const leverageCellTooltip = (props: OpeningLeverageProps) => ({
  title: LEVERAGE_TITLE,
  body: (
    <TooltipWrapper>
      <LeverageDescription />
      <OpeningLeverage {...props} />
    </TooltipWrapper>
  ),
})
