import type { Amount } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { type CollateralToken, CollateralTokenRows } from './CollateralValueTooltip'
import { formatPercentage } from './tooltip.utils'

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

/** Without rows for the market list, which only knows the USD total */
export const totalCollateralTooltip = (rows?: TotalCollateralRowsProps) => ({
  title: t`Total collateral`,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={t`Collateral and converted tokens across all loans.`} />
      {rows && <TotalCollateralRows {...rows} />}
    </TooltipWrapper>
  ),
})
