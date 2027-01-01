import { getBandCount, type PositionStatus } from '@/llamalend/health.utils'
import type { PositionPnlAndRoi } from '@/llamalend/position-pnl.utils'
import { useUserBands } from '@/llamalend/queries/user/user-bands.query'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import type { Amount, Decimal } from '@primitives/decimal.utils'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { maybe, type Nullish, notFalsy } from '@primitives/objects.utils'
import {
  TooltipDescription,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipFooter,
} from '@ui/components/TooltipComponents'
import type { QueryProp, Range } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { formatToken, UNAVAILABLE_TOKEN_SYMBOL } from '@ui/lib/tokens'
import { formatPercentage } from './tooltip.utils'

export type CollateralToken = { amount: Amount | Nullish; symbol: string | Nullish; share: string | null }

export const CollateralTokenRows = ({
  tokens,
  totalTitle,
  total,
}: {
  tokens: CollateralToken[]
  totalTitle: string
  total: string[]
}) => (
  <>
    <TooltipItems secondary>
      {tokens.map(({ amount, symbol, share }) => (
        <TooltipItem key={symbol} title={symbol} variant="independent">
          {notFalsy(formatToken(amount, symbol), share && `(${share})`).join(' ')}
        </TooltipItem>
      ))}
    </TooltipItems>
    <TooltipItem title={totalTitle} variant="independent">
      {total}
    </TooltipItem>
  </>
)

export const CollateralValueDescription = () => (
  <TooltipDescription
    text={t`Collateral at the oracle price, plus any borrow tokens it was converted into. Collateral converts as the price moves through the liquidation range.`}
  />
)

export type DistanceToRangeRowsProps = {
  userPrices: QueryProp<Range<Decimal> | null>
  params: UserMarketParams
  priceUnit: string
}

export const DistanceToRangeRows = ({
  userPrices: { data: rangePrices },
  params,
  priceUnit,
}: DistanceToRangeRowsProps) => {
  const { data: bands } = useUserBands(params)
  const [bottom, top] = rangePrices ?? []
  const formatPrice = (price: Decimal | undefined) =>
    maybe(price, price => `${formatNumber(price, 'token.precise')} ${priceUnit}`) ?? UNAVAILABLE_NOTATION
  return (
    <TooltipItems secondary>
      <TooltipItem title={t`Top of range`} variant="independent">
        {formatPrice(top)}
      </TooltipItem>
      <TooltipItem title={t`Bottom of range`} variant="independent">
        {formatPrice(bottom)}
      </TooltipItem>
      <TooltipItem title={t`Bands`} variant="independent">
        {maybe(bands, bands => `${getBandCount(bands)} (${bands.join(t` to `)})`) ?? UNAVAILABLE_NOTATION}
      </TooltipItem>
    </TooltipItems>
  )
}

export const DistanceToRangeDescription = () => (
  <TooltipDescription
    text={t`Oracle price change needed to reach your liquidation range: negative above it, positive below it. Inside the range it shows "In range".`}
  />
)

export const EquityDescription = () => (
  <TooltipDescription
    text={t`Your position's value at the oracle price, and what a full liquidation takes from you.`}
  />
)

export const HealthDescription = () => (
  <TooltipDescription
    text={t`How far the oracle price is above the position's liquidation range. At 1.00 the price is in the range or below it, and the liquidation buffer shows the risk from there.`}
  />
)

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

const UNTRACKED_LEVERAGE_NOTICE = t`This market has no leverage history, so leverage isn't shown.`

/**
 * A position opened without leverage would show a wrong opening leverage, so it only shows when the position's first
 * action is a recorded leverage zap.
 * There is no loading state: it comes from the same collateral events query as the leverage, so the card metric and the
 * table cell only render once that query has loaded.
 */
const getOpeningLeverageNotice = ({ data, error }: QueryProp<Decimal | null>, isZapLeveraged: boolean | Nullish) =>
  isZapLeveraged === null
    ? UNTRACKED_LEVERAGE_NOTICE
    : isZapLeveraged === false
      ? t`Leverage is shown only for positions that used a leverage action.`
      : error
        ? t`Could not load the opening leverage: ${error.message}`
        : data
          ? undefined
          : t`Opening leverage is known only when the position was opened with a leverage action.`

export type OpeningLeverageProps = { openingLeverage: QueryProp<Decimal | null>; isZapLeveraged: boolean | Nullish }

export const OpeningLeverage = ({ openingLeverage, isZapLeveraged }: OpeningLeverageProps) =>
  maybe(getOpeningLeverageNotice(openingLeverage, isZapLeveraged), notice => <TooltipDescription text={notice} />) ?? (
    <TooltipItems secondary>
      <TooltipItem title={t`Opened at`}>{formatNumber(openingLeverage.data, 'multiplier')}</TooltipItem>
    </TooltipItems>
  )

export const LeverageDescription = () => (
  <TooltipDescription
    text={t`Exposure to the collateral token per unit of equity. It rises as the oracle price falls, until soft liquidation converts the collateral.`}
  />
)

export const LiquidationBufferDescription = () => (
  <TooltipDescription
    text={t`Margin before full liquidation, as a share of the debt. Below 0%, anyone can liquidate the position once the oracle price reaches its range, or just before. A full liquidation takes all the collateral to repay the debt, so the borrower loses the remaining equity.`}
  />
)

export const LiquidationBufferDefinition = () => (
  <>
    <LiquidationBufferDescription />
    <TooltipFormula
      formula={t`Buffer = (R × (1 − d) − D) ÷ D`}
      terms={[
        { symbol: 'R', label: t`borrow tokens held after converting through the whole liquidation range` },
        { symbol: 'd', label: t`liquidation discount` },
        { symbol: 'D', label: t`debt` },
      ]}
    />
  </>
)

export const BufferAmountRow = ({ amount }: { amount: string | undefined }) =>
  maybe(amount, amount => (
    <TooltipItems secondary>
      <TooltipItem title={t`Buffer amount`} variant="independent">
        {amount}
      </TooltipItem>
    </TooltipItems>
  ))

export const LtvDescription = () => <TooltipDescription text={t`Debt as a share of collateral value.`} />

/** PNL and ROI of the position in one token, with that token's symbol */
type TokenPnl = { pnl: PositionPnlAndRoi['debt']; symbol: string | undefined }

export type PnlRowsProps = { debt?: TokenPnl; collateral?: TokenPnl }

const TokenPnlItem = ({ pnl: { pnl, roi }, symbol }: TokenPnl) => (
  <TooltipItem title={symbol ?? UNAVAILABLE_TOKEN_SYMBOL}>
    {notFalsy(formatNumber(pnl, 'token.delta'), roi && `(${formatNumber(roi, 'percent.delta')})`).join(' ')}
  </TooltipItem>
)

export const PnlRows = ({ debt, collateral }: PnlRowsProps) =>
  maybe(debt, debt => (
    <TooltipItems secondary>
      <TokenPnlItem {...debt} />
      {collateral && <TokenPnlItem {...collateral} />}
    </TooltipItems>
  ))

export const PnlDescription = () => (
  <TooltipDescription text={t`Gain or loss since you opened, with equity at the market price.`} />
)

export const PnlUnavailableNote = () => (
  <TooltipDescription
    text={t`PNL is not available on the oldest crvUSD markets, or when the position's history or prices are missing.`}
  />
)

export const PnlFooter = () => <TooltipFooter>{t`Excludes swap fees and price impact on closing.`}</TooltipFooter>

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
    t`The oracle price is below your range. Any collateral left converts once the AMM price catches up. After that, nothing converts while the price stays below the range.`,
    t`If the price comes back into the range, conversions and their rebalancing cost resume. Close or repay before that happens.`,
  ],
  liquidatable: [
    t`Anyone can fully liquidate your position now and take the collateral.`,
    t`Repay and close to recover what is left.`,
  ],
}

export const PositionStatusDescription = ({ status }: { status: PositionStatus }) =>
  POSITION_STATUS_DESCRIPTION[status].map(text => <TooltipDescription key={text} text={text} />)

export type TotalCollateralRowsProps = Partial<{
  collateralSymbol: string | null
  totalCollateral: Amount
  borrowedSymbol: string | null
  totalBorrowed: Amount
  combinedCollateralUsdValue: Amount | null
  collateralUsdRate: Amount | null
  borrowedUsdRate: Amount | null
}>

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
    total={[formatNumber(props.combinedCollateralUsdValue, 'usd.amount')]}
  />
)
