import type { ReactNode } from 'react'
import Stack from '@mui/material/Stack'
import type { Amount } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { TooltipDescription, TooltipItem, TooltipItems, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'
import { formatPercentage } from './tooltip.utils'

type TotalCollateralTooltipProps = Partial<{
  collateralSymbol: string | null
  totalCollateral: Amount
  borrowedSymbol: string | null
  totalBorrowed: Amount
  combinedCollateralUsdValue: Amount | null
  collateralUsdRate: Amount | null
  borrowedUsdRate: Amount | null
  description: ReactNode
}>

const MarketCollateralDescription = () => (
  <>
    <TooltipDescription
      text={t`The total collateral deposited and converted in this market, all denominated in the collateral token.`}
    />
    <TooltipDescription text={t`Used as backing for borrowed or minted debt (e.g., crvUSD).`} />
    <TooltipDescription
      text={t`This includes both active positions and collateral currently in the liquidation band (being gradually converted).`}
    />
  </>
)

export const TotalCollateralTooltip = ({
  collateralSymbol,
  totalCollateral,
  borrowedSymbol,
  totalBorrowed,
  combinedCollateralUsdValue,
  collateralUsdRate,
  borrowedUsdRate,
  description = <MarketCollateralDescription />,
}: TotalCollateralTooltipProps) => {
  const collateralPercentage = formatPercentage(totalCollateral, combinedCollateralUsdValue, collateralUsdRate)
  const borrowPercentage = formatPercentage(totalBorrowed, combinedCollateralUsdValue, borrowedUsdRate)

  return (
    <TooltipWrapper>
      {description}

      <Stack>
        <TooltipItems secondary>
          <TooltipItem title={t`Deposit token`} variant="independent">
            {formatToken(totalCollateral, collateralSymbol)}
            {collateralPercentage && ` (${collateralPercentage})`}
          </TooltipItem>
          <TooltipItem title={t`Borrow token`} variant="independent">
            {formatToken(totalBorrowed, borrowedSymbol)}
            {borrowPercentage && ` (${borrowPercentage})`}
          </TooltipItem>
        </TooltipItems>
      </Stack>

      <TooltipItem title={t`Total collateral value`} variant="independent">
        {formatNumber(combinedCollateralUsdValue, 'usd.amount')}
      </TooltipItem>
    </TooltipWrapper>
  )
}
