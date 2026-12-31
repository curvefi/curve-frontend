import { POSITION_STATUS_BADGE } from '@/llamalend/features/market-position-details/health/position-status'
import type { SupplyAsset } from '@/llamalend/features/market-position-details/SupplyPositionDetails'
import type { PositionStatus } from '@/llamalend/health.utils'
import type { EquityLeverage } from '@/llamalend/hooks/useEquityLeverage'
import type { BandRangeOrEmpty } from '@/llamalend/llama.utils'
import type { UserBalances } from '@/llamalend/queries/user/user-balances.query'
import type { Amount, Decimal } from '@primitives/decimal.utils'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { type Nullish, maybe, maybes, notFalsy } from '@primitives/objects.utils'
import {
  TooltipFormula,
  TooltipWrapper,
  TooltipDescription,
  TooltipFooter,
  TooltipItem,
  TooltipItems,
} from '@ui/components/TooltipComponents'
import type { QueryProp } from '@ui/features/queries/util'
import { decimalDiv, decimalMinus, decimalMultiply } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'
import {
  type CollateralToken,
  CollateralValueDescription,
  CollateralTokenRows,
  type TotalCollateralRowsProps,
  TotalCollateralRows,
  EquityDescription,
  type PnlRowsProps,
  PnlDescription,
  PnlRows,
  PnlUnavailableNote,
  PnlFooter,
  LeverageDescription,
  OpeningLeverage,
  type OpeningLeverageProps,
  LtvDescription,
  HealthDefinition,
  PositionStatusDescription,
  HealthDescription,
  LiquidationBufferDefinition,
  BufferAmountRow,
  LiquidationBufferDescription,
  type DistanceToRangeRowsProps,
  DistanceToRangeDescription,
  DistanceToRangeRows,
} from './PositionTooltipContents'
import { formatPercentage } from './tooltip.utils'

const COLLATERAL_VALUE_TITLE = t`Collateral value`

export const getPositionCollateralTokens = ({
  collateral,
  oraclePrice,
  collateralSymbol,
  converted,
  borrowSymbol,
  value,
}: {
  collateral: Amount | Nullish
  oraclePrice: Amount | Nullish
  collateralSymbol: string | Nullish
  converted: Amount | Nullish
  borrowSymbol: string | Nullish
  value: Amount | Nullish
}): CollateralToken[] => [
  { amount: collateral, symbol: collateralSymbol, share: formatPercentage(collateral, value, oraclePrice) },
  { amount: converted, symbol: borrowSymbol, share: formatPercentage(converted, value) },
]

type CollateralValueTooltipProps = { tokens?: CollateralToken[]; total?: string[] }

export const collateralValueTooltip = ({ tokens, total = [] }: CollateralValueTooltipProps = {}) => ({
  title: COLLATERAL_VALUE_TITLE,
  body: (
    <TooltipWrapper>
      <CollateralValueDescription />
      <TooltipFormula
        formula={t`V = C + X`}
        terms={[
          { symbol: 'C', label: t`collateral tokens × oracle price` },
          { symbol: 'X', label: t`borrow tokens the collateral was converted into` },
        ]}
      />
      {tokens && <CollateralTokenRows tokens={tokens} totalTitle={COLLATERAL_VALUE_TITLE} total={total} />}
    </TooltipWrapper>
  ),
})

export const collateralValueCellTooltip = (tokens: CollateralToken[], total: string[]) => ({
  title: COLLATERAL_VALUE_TITLE,
  body: (
    <TooltipWrapper>
      <CollateralValueDescription />
      <CollateralTokenRows tokens={tokens} totalTitle={COLLATERAL_VALUE_TITLE} total={total} />
    </TooltipWrapper>
  ),
})

export const totalCollateralTooltip = (rows?: TotalCollateralRowsProps) => ({
  title: t`Total collateral`,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={t`Collateral and converted tokens across all loans.`} />
      {rows && <TotalCollateralRows {...rows} />}
    </TooltipWrapper>
  ),
})

export const debtTooltip = () => ({
  title: t`Debt`,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={t`What you owe, interest included.`} />
    </TooltipWrapper>
  ),
})

const EQUITY_TITLE = t`Equity`

const EQUITY_CLOSING_NOTE = t`If you sell collateral to close, it swaps at the market price, minus fees and price impact, so you can get a different amount.`

export const equityTooltip = () => ({
  title: EQUITY_TITLE,
  body: (
    <TooltipWrapper>
      <EquityDescription />
      <TooltipFormula
        formula={t`Equity = C + X − D`}
        terms={[
          { symbol: 'C', label: t`collateral tokens × oracle price` },
          { symbol: 'X', label: t`borrow tokens your collateral was converted into` },
          { symbol: 'D', label: t`debt` },
        ]}
      />
      <TooltipFooter>{EQUITY_CLOSING_NOTE}</TooltipFooter>
    </TooltipWrapper>
  ),
})

export const equityCellTooltip = () => ({
  title: EQUITY_TITLE,
  body: (
    <TooltipWrapper>
      <EquityDescription />
      <TooltipFooter>{EQUITY_CLOSING_NOTE}</TooltipFooter>
    </TooltipWrapper>
  ),
})

const PNL_TITLE = t`PNL (ROI %)`

export const pnlTooltip = (rows: PnlRowsProps = {}) => ({
  title: PNL_TITLE,
  body: (
    <TooltipWrapper>
      <PnlDescription />
      <TooltipFormula formula={t`PNL = Eₘ + W − N`} />
      <TooltipFormula
        formula={t`ROI = PNL ÷ (N + R)`}
        terms={[
          { symbol: 'Eₘ', label: t`equity, at the market price` },
          { symbol: 'W', label: t`borrow tokens sent to your wallet, minus repays from it` },
          { symbol: 'N', label: t`net deposits: what you put in, minus what you withdrew, at the prices of the time` },
          { symbol: 'R', label: t`what you repaid from your wallet beyond the borrow tokens sent to it, or 0` },
        ]}
      />
      {rows.debt ? <PnlRows {...rows} /> : <PnlUnavailableNote />}
      <PnlFooter />
    </TooltipWrapper>
  ),
})

export const pnlCellTooltip = (rows: PnlRowsProps) => ({
  title: PNL_TITLE,
  body: (
    <TooltipWrapper>
      <PnlDescription />
      {rows.debt ? (
        <>
          <PnlRows {...rows} />
          <PnlFooter />
        </>
      ) : (
        <PnlUnavailableNote />
      )}
    </TooltipWrapper>
  ),
})

const LEVERAGE_TITLE = t`Leverage`

export const leverageTooltip = (equityLeverage?: Pick<EquityLeverage, 'isZapLeveraged' | 'opening'>) => ({
  title: LEVERAGE_TITLE,
  body: (
    <TooltipWrapper>
      <LeverageDescription />
      <TooltipFormula
        formula={t`Leverage = C ÷ E`}
        terms={[
          { symbol: 'C', label: t`collateral tokens × oracle price` },
          { symbol: 'E', label: t`equity` },
        ]}
      />
      {equityLeverage && (
        <OpeningLeverage openingLeverage={equityLeverage.opening} isZapLeveraged={equityLeverage.isZapLeveraged.data} />
      )}
    </TooltipWrapper>
  ),
})

export const leverageCellTooltip = (props: OpeningLeverageProps) => ({
  title: LEVERAGE_TITLE,
  body: (
    <TooltipWrapper>
      <LeverageDescription />
      <OpeningLeverage {...props} />
    </TooltipWrapper>
  ),
})

const LTV_TITLE = t`LTV`

export const ltvTooltip = () => ({
  title: LTV_TITLE,
  body: (
    <TooltipWrapper>
      <LtvDescription />
      <TooltipFormula formula={t`LTV = Debt ÷ Collateral value`} />
    </TooltipWrapper>
  ),
})

export const ltvCellTooltip = () => ({
  title: LTV_TITLE,
  body: (
    <TooltipWrapper>
      <LtvDescription />
    </TooltipWrapper>
  ),
})

const HEALTH_TITLE = t`Health`

export const healthTooltip = (status?: PositionStatus) => ({
  title: HEALTH_TITLE,
  body: (
    <TooltipWrapper testId={status && `health-tooltip-status-${status}`}>
      <HealthDefinition />
      {status && <PositionStatusDescription status={status} />}
    </TooltipWrapper>
  ),
})

export const healthCellTooltip = (status: PositionStatus) => ({
  title: HEALTH_TITLE,
  body: (
    <TooltipWrapper>
      <HealthDescription />
      <PositionStatusDescription status={status} />
    </TooltipWrapper>
  ),
})

export const positionStatusTooltip = (status: PositionStatus) => ({
  title: POSITION_STATUS_BADGE[status].label,
  body: (
    <TooltipWrapper>
      <PositionStatusDescription status={status} />
    </TooltipWrapper>
  ),
})

const LIQUIDATION_BUFFER_TITLE = t`Liquidation buffer`

export const liquidationBufferTooltip = (amount?: string) => ({
  title: LIQUIDATION_BUFFER_TITLE,
  body: (
    <TooltipWrapper>
      <LiquidationBufferDefinition />
      <BufferAmountRow amount={amount} />
    </TooltipWrapper>
  ),
})

export const liquidationBufferCellTooltip = (amount?: string) => ({
  title: LIQUIDATION_BUFFER_TITLE,
  body: (
    <TooltipWrapper>
      <LiquidationBufferDescription />
      <BufferAmountRow amount={amount} />
    </TooltipWrapper>
  ),
})

export const LIQUIDATION_RANGE_TITLE = t`Liquidation range`

export const liquidationRangeTooltip = ({ minBands = 4, maxBands = 50 }: BandRangeOrEmpty) => ({
  title: LIQUIDATION_RANGE_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription
        text={t`The price range where soft liquidation converts your collateral: into the borrow token as the oracle price falls through it, and back as it rises.`}
      />
      <TooltipDescription
        text={t`The range is split into bands, ${minBands} to ${maxBands}. Each band converts as the price crosses it. More bands give a wider range, a lower max LTV and a lower rebalancing cost. Fewer bands allow a higher LTV.`}
      />
      <TooltipDescription
        text={t`The bottom of the range is not where full liquidation happens. Full liquidation depends on your liquidation buffer.`}
      />
    </TooltipWrapper>
  ),
})

const DISTANCE_TO_RANGE_TITLE = t`Distance to range`

const FULL_LIQUIDATION_NOTE = t`Full liquidation depends on the liquidation buffer, not on the bottom of the range.`

export const distanceToRangeTooltip = (rows?: DistanceToRangeRowsProps) => ({
  title: DISTANCE_TO_RANGE_TITLE,
  body: (
    <TooltipWrapper>
      <DistanceToRangeDescription />
      <TooltipFormula
        formula={t`Distance = (p↑ − p) ÷ p above, (p↓ − p) ÷ p below`}
        terms={[
          { symbol: 'p', label: t`oracle price` },
          { symbol: 'p↑, p↓', label: t`top, bottom of your range` },
        ]}
      />
      {rows && <DistanceToRangeRows {...rows} />}
      <TooltipFooter>{FULL_LIQUIDATION_NOTE}</TooltipFooter>
    </TooltipWrapper>
  ),
})

export const distanceToRangeCellTooltip = () => ({
  title: DISTANCE_TO_RANGE_TITLE,
  body: (
    <TooltipWrapper>
      <DistanceToRangeDescription />
      <TooltipFooter>{FULL_LIQUIDATION_NOTE}</TooltipFooter>
    </TooltipWrapper>
  ),
})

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

export const vaultSharesTooltip = () => ({
  title: t`Vault shares`,
  body: (
    <TooltipWrapper>
      <TooltipDescription
        text={t`Your shares of the vault. Their count stays the same while their value grows with interest.`}
      />
      <TooltipFormula formula={t`Value = shares × price per share`} />
    </TooltipWrapper>
  ),
})
