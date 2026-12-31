import type { SupplyAsset } from '@/llamalend/features/market-position-details/SupplyPositionDetails'
import type { UserBalances } from '@/llamalend/queries/user/user-balances.query'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { type Nullish, maybe, maybes, notFalsy } from '@primitives/objects.utils'
import { TooltipDescription, TooltipItem, TooltipItems, TooltipWrapper } from '@ui/components/TooltipComponents'
import type { QueryProp } from '@ui/features/queries/util'
import { decimalDiv, decimalMinus, decimalMultiply } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'

const formatAmount = (percentage: Decimal | Nullish, depositedAmount: Decimal | Nullish, symbol: string | Nullish) =>
  maybes([percentage, depositedAmount, symbol], (percentage, depositedAmount, symbol) =>
    formatToken(decimalMultiply(percentage, depositedAmount), symbol),
  )

const formatPercentageDisplay = (percentage: Decimal | Nullish) =>
  maybe(percentage, p => formatNumber(decimalMultiply(p, '100'), 'percent.rate')) ?? UNAVAILABLE_NOTATION

export const amountSuppliedTooltip = ({
  balances: { data: balances },
  supplyAsset: { data: supplyAsset },
}: {
  balances: QueryProp<UserBalances>
  supplyAsset: QueryProp<SupplyAsset>
}) => {
  const { totalShares: value, gauge: staked } = balances ?? {}
  const { symbol, depositedAmount, depositedUsdValue } = supplyAsset ?? {}

  const unstaked = maybes([value, staked], (value, staked) => decimalMinus(value, staked))
  const unstakedPercentage = maybes([value, unstaked], (value, unstaked) =>
    +value ? decimalDiv(unstaked, value) : null,
  )
  const stakedPercentage = maybes([value, staked], (value, staked) => (+value ? decimalDiv(staked, value) : null))

  return {
    title: t`Amount supplied`,
    body: (
      <TooltipWrapper>
        <TooltipDescription
          text={t`Borrow token you supplied, with interest earned. Only the staked part earns CRV.`}
        />
        <TooltipItems secondary>
          <TooltipItem variant="independent" title={t`Staked`}>
            {notFalsy(
              formatAmount(stakedPercentage, depositedAmount, symbol) ?? UNAVAILABLE_NOTATION,
              `(${formatPercentageDisplay(stakedPercentage)})`,
            ).join(' ')}
          </TooltipItem>
          <TooltipItem variant="independent" title={t`Unstaked`}>
            {notFalsy(
              formatAmount(unstakedPercentage, depositedAmount, symbol) ?? UNAVAILABLE_NOTATION,
              `(${formatPercentageDisplay(unstakedPercentage)})`,
            ).join(' ')}
          </TooltipItem>
        </TooltipItems>
        <TooltipItem variant="primary" title={t`Total supplied`}>
          {maybes([depositedAmount, symbol], (depositedAmount, symbol) => formatToken(depositedAmount, symbol)) ??
            UNAVAILABLE_NOTATION}
          {formatNumber(depositedUsdValue, 'usd.notional')}
        </TooltipItem>
      </TooltipWrapper>
    ),
  }
}
