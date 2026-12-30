import { TooltipDescription, TooltipFooter, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const MAX_LEVERAGE_TITLE = t`Max leverage`

const MaxLeverageDescription = () => (
  <TooltipDescription
    text={t`Highest leverage a new position can open at, with 4 bands and a swap at the oracle price. Swap fees, price impact and low liquidity reduce it.`}
  />
)

export const MaxLeverageTooltipContent = () => (
  <TooltipWrapper>
    <MaxLeverageDescription />
    <TooltipFormula
      formula={t`Max leverage ≈ 1 + 0.97 × R ÷ (1 − R)`}
      terms={[
        { symbol: 'R', label: t`Max LTV × band price ÷ oracle price` },
        { symbol: t`band price`, label: t`highest band a new loan can use, at or below the oracle price` },
      ]}
    />
    <TooltipFooter>{t`0.97 is a 3% safety margin on the maximum debt.`}</TooltipFooter>
  </TooltipWrapper>
)

export const maxLeverageTooltip = () => ({ title: MAX_LEVERAGE_TITLE, body: <MaxLeverageTooltipContent /> })

/** A table cell explains itself with its own values: the formula stays in the column header */
export const maxLeverageCellTooltip = () => ({
  title: MAX_LEVERAGE_TITLE,
  body: (
    <TooltipWrapper>
      <MaxLeverageDescription />
    </TooltipWrapper>
  ),
})
