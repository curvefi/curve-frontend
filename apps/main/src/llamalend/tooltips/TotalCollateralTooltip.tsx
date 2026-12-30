import type { Amount } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { type CollateralToken, CollateralTokenRows } from './CollateralValueTooltip'
import { formatPercentage } from './tooltip.utils'

const TOTAL_COLLATERAL_TITLE = t`Total collateral`
const TOTAL_COLLATERAL_DESCRIPTION = t`Collateral and converted tokens across all loans, in USD.`

export type TotalCollateralRowsProps = Partial<{
  collateralSymbol: string | null
  totalCollateral: Amount
  borrowedSymbol: string | null
  totalBorrowed: Amount
  combinedCollateralUsdValue: Amount | null
  collateralUsdRate: Amount | null
  borrowedUsdRate: Amount | null
}>

/** The collateral and converted tokens, with their share of the USD total */
const getTotalCollateralTokens = ({
  collateralSymbol,
  totalCollateral,
  borrowedSymbol,
  totalBorrowed,
  combinedCollateralUsdValue,
  collateralUsdRate,
  borrowedUsdRate,
}: TotalCollateralRowsProps): CollateralToken[] => [
  {
    amount: totalCollateral,
    symbol: collateralSymbol,
    share: formatPercentage(totalCollateral, combinedCollateralUsdValue, collateralUsdRate),
  },
  {
    amount: totalBorrowed,
    symbol: borrowedSymbol,
    share: formatPercentage(totalBorrowed, combinedCollateralUsdValue, borrowedUsdRate),
  },
]

export const TotalCollateralRows = (props: TotalCollateralRowsProps) => (
  <CollateralTokenRows
    tokens={getTotalCollateralTokens(props)}
    totalTitle={t`Total`}
    total={formatNumber(props.combinedCollateralUsdValue, 'usd.amount')}
  />
)

export const TotalCollateralTooltipContent = (props: TotalCollateralRowsProps) => (
  <TooltipWrapper>
    <TooltipDescription text={TOTAL_COLLATERAL_DESCRIPTION} />
    <TotalCollateralRows {...props} />
  </TooltipWrapper>
)

export const totalCollateralTooltip = (props: TotalCollateralRowsProps) => ({
  title: TOTAL_COLLATERAL_TITLE,
  body: <TotalCollateralTooltipContent {...props} />,
})

/** Without the rows per token: the market list only knows the USD total */
export const totalCollateralUsdTooltip = () => ({
  title: TOTAL_COLLATERAL_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={TOTAL_COLLATERAL_DESCRIPTION} />
    </TooltipWrapper>
  ),
})
