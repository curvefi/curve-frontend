import { TooltipDescription, TooltipFooter, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const EQUITY_TITLE = t`Equity`

export const EquityTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`Your position's value at the oracle price, and what a full liquidation takes from you.`}
    />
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
    <TooltipFooter>{t`Closing swaps at the market price, so you get this minus price impact.`}</TooltipFooter>
  </TooltipWrapper>
)

export const equityTooltip = () => ({ title: EQUITY_TITLE, body: <EquityTooltipContent /> })
