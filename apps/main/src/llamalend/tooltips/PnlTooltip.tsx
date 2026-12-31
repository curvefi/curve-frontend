import type { PositionPnlAndRoi } from '@/llamalend/position-pnl.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe, notFalsy } from '@primitives/objects.utils'
import {
  TooltipDescription,
  TooltipFooter,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipWrapper,
} from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { UNAVAILABLE_TOKEN_SYMBOL } from '@ui/lib/tokens'

export const PNL_TITLE = t`PNL (ROI %)`

/** PNL and ROI of the position in one token, with that token's symbol */
export type TokenPnl = { pnl: PositionPnlAndRoi['debt']; symbol: string | undefined }
type PnlRowsProps = { debt?: TokenPnl; collateral?: TokenPnl }

const TokenPnlItem = ({ pnl: { pnl, roi }, symbol }: TokenPnl) => (
  <TooltipItem title={symbol ?? UNAVAILABLE_TOKEN_SYMBOL}>
    {notFalsy(formatNumber(pnl, 'token.delta'), roi && `(${formatNumber(roi, 'percent.delta')})`).join(' ')}
  </TooltipItem>
)

/** The position's PNL in the debt token, then in the collateral token, when known */
const PnlRows = ({ debt, collateral }: PnlRowsProps) =>
  maybe(debt, debt => (
    <TooltipItems secondary>
      <TokenPnlItem {...debt} />
      {collateral && <TokenPnlItem {...collateral} />}
    </TooltipItems>
  ))

const PnlDescription = () => (
  <TooltipDescription text={t`Gain or loss since you opened, with equity at the market price.`} />
)

const PnlUnavailableNote = () => (
  <TooltipDescription
    text={t`PNL is not available on the oldest crvUSD markets, or when the position's history or prices are missing.`}
  />
)

const PnlFooter = () => <TooltipFooter>{t`Excludes swap fees and price impact on closing.`}</TooltipFooter>

/** R is max(−W, 0), see getPnlAndRoi */
export const PnlTooltipContent = (rows: PnlRowsProps) => (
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
)

export const pnlTooltip = (rows: PnlRowsProps = {}) => ({ title: PNL_TITLE, body: <PnlTooltipContent {...rows} /> })

/** A table cell explains itself with its own values: the formula stays in the column header */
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
