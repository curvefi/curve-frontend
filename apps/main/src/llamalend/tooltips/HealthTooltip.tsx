import type { PositionStatus } from '@/llamalend/health.utils'
import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { PositionStatusDescription } from './PositionStatusTooltip'

export const HEALTH_TITLE = t`Health`

export const HealthDescription = () => (
  <TooltipDescription
    text={t`How far the oracle price is above the position's liquidation range. At 1.00 the price is in the range or below it, and the liquidation buffer shows the risk from there.`}
  />
)

/** Written for any borrower, so the market participants table can reuse it */
export const HealthDefinition = () => (
  <>
    <HealthDescription />
    <TooltipFormula
      formula={t`Health = max(p ÷ p↑, 1)`}
      terms={[
        { symbol: 'p', label: t`oracle price` },
        { symbol: 'p↑', label: t`top of the liquidation range` },
      ]}
    />
  </>
)

/** The definition, followed by the position status when there is one */
export const HealthTooltipContent = ({ status }: { status?: PositionStatus }) => (
  <TooltipWrapper testId={status && `health-tooltip-status-${status}`}>
    <HealthDefinition />
    {status && <PositionStatusDescription status={status} />}
  </TooltipWrapper>
)

export const healthTooltip = (status?: PositionStatus) => ({
  title: HEALTH_TITLE,
  body: <HealthTooltipContent status={status} />,
})

/** A table cell explains itself with its own values: the formula stays in the column header */
export const healthCellTooltip = (status: PositionStatus) => ({
  title: HEALTH_TITLE,
  body: (
    <TooltipWrapper>
      <HealthDescription />
      <PositionStatusDescription status={status} />
    </TooltipWrapper>
  ),
})
