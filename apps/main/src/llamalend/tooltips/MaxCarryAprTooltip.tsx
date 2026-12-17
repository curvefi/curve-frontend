import { formatNumber } from '@primitives/number.utils'
import { maybes } from '@primitives/objects.utils'
import {
  TooltipDescription,
  TooltipFooter,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipWrapper,
} from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const MAX_CARRY_APR_TITLE = t`Max carry APR`

export type MaxCarryApr = {
  value: number | undefined
  leverage: number | null
  collateralApy: number | null
  borrowApy: number | null
}

type MaxCarryAprRowsProps = Partial<Pick<MaxCarryApr, 'leverage' | 'collateralApy' | 'borrowApy'>>

export const MaxCarryAprTooltipContent = ({ leverage, collateralApy, borrowApy }: MaxCarryAprRowsProps) => (
  <TooltipWrapper>
    <TooltipDescription text={t`≈ Yearly return on your equity at max leverage.`} />
    <TooltipFormula formula={t`Max carry APR = L × y − (L − 1) × B`} />
    {maybes([leverage, collateralApy, borrowApy], (lev, colApy, borApy) => (
      <TooltipItems secondary>
        <TooltipItem title={t`Max leverage (L)`}>{formatNumber(lev, 'multiplier')}</TooltipItem>
        <TooltipItem title={t`Collateral yield (y)`}>{formatNumber(colApy, 'percent.rate')}</TooltipItem>
        <TooltipItem title={t`Borrow APR (B)`}>{formatNumber(borApy, 'percent.rate')}</TooltipItem>
      </TooltipItems>
    ))}
    <TooltipFooter>{t`Excludes incentives.`}</TooltipFooter>
  </TooltipWrapper>
)

export const maxCarryAprTooltip = (rows: MaxCarryAprRowsProps = {}) => ({
  title: MAX_CARRY_APR_TITLE,
  body: <MaxCarryAprTooltipContent {...rows} />,
})
