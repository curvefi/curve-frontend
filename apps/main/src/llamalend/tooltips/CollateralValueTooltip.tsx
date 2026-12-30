import type { ReactNode } from 'react'
import type { Amount } from '@primitives/decimal.utils'
import { notFalsy, type Nullish } from '@primitives/objects.utils'
import {
  TooltipDescription,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipWrapper,
} from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'
import { formatPercentage } from './tooltip.utils'

export const COLLATERAL_VALUE_TITLE = t`Collateral value`

/** One token held as collateral, with its share of the total value when known */
export type CollateralToken = { amount: Amount | Nullish; symbol: string | Nullish; share: string | null }

/** The collateral and converted tokens of a position, with their share of the collateral value (in borrow tokens) */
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

/** One row per collateral token, then the total */
export const CollateralTokenRows = ({
  tokens,
  totalTitle,
  total,
}: {
  tokens: CollateralToken[]
  totalTitle: string
  total: ReactNode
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
    text={t`Collateral at the oracle price, plus any borrow tokens it was converted into. Collateral converts only while the oracle price is in the liquidation range.`}
  />
)

/** Written for any borrower, so the market participants table can reuse it */
export const CollateralValueDefinition = () => (
  <>
    <CollateralValueDescription />
    <TooltipFormula
      formula={t`V = C + X`}
      terms={[
        { symbol: 'C', label: t`collateral tokens × oracle price` },
        {
          symbol: 'X',
          label: t`borrow tokens the collateral was converted into while the oracle price was in the liquidation range`,
        },
      ]}
    />
  </>
)

type CollateralValueTooltipContentProps = { tokens?: CollateralToken[]; total?: ReactNode }

/** The definition, then the rows per token when they are given */
export const CollateralValueTooltipContent = ({ tokens, total }: CollateralValueTooltipContentProps) => (
  <TooltipWrapper>
    <CollateralValueDefinition />
    {tokens && <CollateralTokenRows tokens={tokens} totalTitle={COLLATERAL_VALUE_TITLE} total={total} />}
  </TooltipWrapper>
)

export const collateralValueTooltip = (props: CollateralValueTooltipContentProps = {}) => ({
  title: COLLATERAL_VALUE_TITLE,
  body: <CollateralValueTooltipContent {...props} />,
})

/** A table cell explains itself with its own values: the formula stays in the column header */
export const collateralValueCellTooltip = (tokens: CollateralToken[], total: ReactNode) => ({
  title: COLLATERAL_VALUE_TITLE,
  body: (
    <TooltipWrapper>
      <CollateralValueDescription />
      <CollateralTokenRows tokens={tokens} totalTitle={COLLATERAL_VALUE_TITLE} total={total} />
    </TooltipWrapper>
  ),
})
