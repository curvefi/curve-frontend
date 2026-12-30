import { MarketType } from '@evm-ui/types/market'
import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const SOLVENCY_TITLE = t`Market solvency`

const SOLVENCY_DESCRIPTION: Record<MarketType, string> = {
  [MarketType.Lend]: t`Share of lender deposits still backed after bad debt.`,
  [MarketType.Mint]: t`Mint markets take no lender deposits, so they show no solvency.`,
}

export const SolvencyTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription text={SOLVENCY_DESCRIPTION[MarketType.Lend]} />
    <TooltipFormula formula={t`Solvency = (total assets − bad debt) ÷ total assets`} />
    <TooltipDescription text={SOLVENCY_DESCRIPTION[MarketType.Mint]} />
  </TooltipWrapper>
)

export const solvencyTooltip = () => ({ title: SOLVENCY_TITLE, body: <SolvencyTooltipContent /> })

/** A table cell explains itself with its own values: the formula stays in the column header */
export const solvencyCellTooltip = (type: MarketType) => ({
  title: SOLVENCY_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={SOLVENCY_DESCRIPTION[type]} />
    </TooltipWrapper>
  ),
})
