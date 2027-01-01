import { formatPercentage } from '@/llamalend/tooltips/tooltip.utils'
import { Stack } from '@mui/material'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import type { Nullish } from '@primitives/objects.utils'
import { TooltipDescription, TooltipItem, TooltipItems, TooltipWrapper } from '@ui/components/TooltipComponents'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'

type TokenValues = { value: Decimal | Nullish; symbol: string | undefined; conversionRate?: Decimal | number | null }

type LegacyCollateralMetricTooltipContentProps = {
  totalValue: Decimal | Nullish
  totalValueUsd: QueryProp<Decimal>
  collateral: TokenValues
  borrow: TokenValues
}

export const LegacyCollateralMetricTooltipContent = ({
  collateral,
  borrow,
  totalValue,
  totalValueUsd: { data: totalValueUsd },
}: LegacyCollateralMetricTooltipContentProps) => (
  <TooltipWrapper>
    <TooltipDescription
      text={[
        t`Collateral value is taken by multiplying tokens in collateral by the oracle price.`,
        t`In soft liquidation, it may include ${borrow?.symbol ?? 'borrow tokens'} due to liquidation protection.`,
      ].join(' ')}
    />

    <Stack>
      <TooltipItems secondary>
        <TooltipItem title={t`Deposit token`} variant="independent">
          {formatToken(collateral?.value, collateral?.symbol)}
          {formatPercentage(collateral?.value, totalValue, collateral?.conversionRate)}
        </TooltipItem>
        <TooltipItem title={t`Borrow token`} variant="independent">
          {formatToken(borrow?.value, borrow?.symbol)}
          {formatPercentage(borrow?.value, totalValue, borrow?.conversionRate)}
        </TooltipItem>
      </TooltipItems>
    </Stack>
    <Stack>
      <TooltipItem title={t`Total collateral value`} variant="independent">
        {formatToken(totalValue, borrow.symbol, 'amount')}
        {formatNumber(totalValueUsd, 'usd.amount')}
      </TooltipItem>
    </Stack>
  </TooltipWrapper>
)
