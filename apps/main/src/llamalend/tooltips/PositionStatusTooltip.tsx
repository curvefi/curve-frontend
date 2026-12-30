import { POSITION_STATUS_BADGE } from '@/llamalend/features/market-position-details/health/position-status'
import type { PositionStatus } from '@/llamalend/health.utils'
import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

const POSITION_STATUS_DESCRIPTION: Record<PositionStatus, string[]> = {
  aboveRange: [t`The oracle price is above your range. Nothing converts.`],
  nearRange: [
    t`The oracle price is close to your liquidation range. Soft liquidation starts once the price reaches it.`,
    t`Repay debt or add collateral to move your range further away.`,
  ],
  inRange: [
    t`The oracle price is in your range. The AMM converts collateral to the borrow token as it falls and back as it rises. Each conversion has a rebalancing cost that lowers your buffer.`,
    t`You can repay or close, not add collateral. Below 0% buffer, your position can be fully liquidated.`,
  ],
  belowRange: [
    t`The oracle price is below your range. No conversion happens outside of the range and collateral composition will remain as is.`,
    t`If the price comes back into the range, conversions and their rebalancing cost resume. Close or repay before that happens.`,
  ],
  liquidatable: [
    t`Anyone can fully liquidate your position now and take the collateral.`,
    t`Repay and close to recover what is left.`,
  ],
}

export const PositionStatusDescription = ({ status }: { status: PositionStatus }) =>
  POSITION_STATUS_DESCRIPTION[status].map(text => <TooltipDescription key={text} text={text} />)

export const PositionStatusTooltipContent = ({ status }: { status: PositionStatus }) => (
  <TooltipWrapper>
    <PositionStatusDescription status={status} />
  </TooltipWrapper>
)

export const positionStatusTooltip = (status: PositionStatus) => ({
  title: POSITION_STATUS_BADGE[status].label,
  body: <PositionStatusTooltipContent status={status} />,
})
