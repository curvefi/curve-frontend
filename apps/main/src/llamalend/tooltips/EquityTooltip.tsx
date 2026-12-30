import { TooltipDescription, TooltipFooter, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const EQUITY_TITLE = t`Equity`

const CLOSING_NOTE = t`If you sell collateral to close, it swaps at the market price, minus fees and price impact, so you can get a different amount.`

const EquityDescription = () => (
  <TooltipDescription
    text={t`Your position's value at the oracle price, and what a full liquidation takes from you.`}
  />
)

export const EquityTooltipContent = () => (
  <TooltipWrapper>
    <EquityDescription />
    <TooltipFormula
      formula={t`Equity = C + X − D`}
      terms={[
        { symbol: 'C', label: t`collateral tokens × oracle price` },
        {
          symbol: 'X',
          label: t`borrow tokens your collateral was converted into while the oracle price was in your liquidation range`,
        },
        { symbol: 'D', label: t`debt` },
      ]}
    />
    <TooltipFooter>{CLOSING_NOTE}</TooltipFooter>
  </TooltipWrapper>
)

export const equityTooltip = () => ({ title: EQUITY_TITLE, body: <EquityTooltipContent /> })

/** A table cell explains itself with its own values: the formula stays in the column header */
export const equityCellTooltip = () => ({
  title: EQUITY_TITLE,
  body: (
    <TooltipWrapper>
      <EquityDescription />
      <TooltipFooter>{CLOSING_NOTE}</TooltipFooter>
    </TooltipWrapper>
  ),
})
