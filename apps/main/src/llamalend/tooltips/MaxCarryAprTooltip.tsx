import { formatNumber } from '@primitives/number.utils'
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
    <TooltipDescription text={t`≈ Yearly return on your equity at max leverage and current rates.`} />
    <TooltipFormula formula={t`Max carry APR = L × y − (L − 1) × B`} />
    <TooltipItems secondary>
      <TooltipItem title={t`Max leverage (L)`}>{formatNumber(leverage, 'multiplier')}</TooltipItem>
      <TooltipItem title={t`Collateral yield APY (y)`}>{formatNumber(collateralApy, 'percent.rate')}</TooltipItem>
      <TooltipItem title={t`Borrow APY (B)`}>{formatNumber(borrowApy, 'percent.rate')}</TooltipItem>
    </TooltipItems>
    <TooltipFooter>{t`Excludes incentives and LP trading fees.`}</TooltipFooter>
  </TooltipWrapper>
)

export const maxCarryAprTooltip = (rows: MaxCarryAprRowsProps = {}) => ({
  title: MAX_CARRY_APR_TITLE,
  body: <MaxCarryAprTooltipContent {...rows} />,
})
