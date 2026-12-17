import type { SupplyAsset } from '@/llamalend/features/market-position-details/SupplyPositionDetails'
import type { UserBalances } from '@/llamalend/queries/user/user-balances.query'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { type Nullish, maybe, maybes } from '@primitives/objects.utils'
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

export const AmountSuppliedTooltipContent = ({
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

  return (
    <TooltipWrapper>
      <TooltipDescription
        text={t`The total amount of the debt token (e.g., crvUSD) you have deposited into this lending market.`}
      />
      <TooltipDescription text={t`This capital is used by borrowers and earns interest and potentially rewards.`} />
      <TooltipDescription text={t`Only staked supplied amounts are elligible for extra CRV rewards.`} />
      <TooltipItems secondary>
        <TooltipItem title={t`Total staked / unstaked`}>
          {`${formatPercentageDisplay(stakedPercentage)} / ${formatPercentageDisplay(unstakedPercentage)}`}
        </TooltipItem>
        <TooltipItem variant="subItem" title={t`Staked`}>
          {formatAmount(stakedPercentage, depositedAmount, symbol) ?? UNAVAILABLE_NOTATION}
        </TooltipItem>
        <TooltipItem variant="subItem" title={t`Unstaked`}>
          {formatAmount(unstakedPercentage, depositedAmount, symbol) ?? UNAVAILABLE_NOTATION}
        </TooltipItem>
      </TooltipItems>
      <TooltipItem variant="primary" title={t`Total supplied`}>
        {maybes([depositedAmount, symbol], (depositedAmount, symbol) => formatToken(depositedAmount, symbol)) ??
          UNAVAILABLE_NOTATION}
        {formatNumber(depositedUsdValue, 'usd.notional')}
      </TooltipItem>
    </TooltipWrapper>
  )
}
