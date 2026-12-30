import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const MAX_LEVERAGE_TITLE = t`Max leverage`

const MaxLeverageDescription = () => (
  <TooltipDescription
    text={t`Highest leverage you can open here, at the fewest bands. Swap fees and price impact lower it.`}
  />
)

export const MaxLeverageTooltipContent = () => (
  <TooltipWrapper>
    <MaxLeverageDescription />
    <TooltipFormula formula={t`Max leverage = 1 ÷ (1 − Max LTV)`} />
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
