import { MarketType } from '@evm-ui/types/market'
import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

const SOLVENCY_TITLE = t`Market solvency`

const SOLVENCY_DESCRIPTION: Record<MarketType, string> = {
  [MarketType.Lend]: t`Share of lender deposits still backed after bad debt.`,
  [MarketType.Mint]: t`Mint markets take no lender deposits, so they show no solvency.`,
}

/** The column header covers the mint markets too */
export const solvencyTooltip = ({ isHeader }: { isHeader: boolean }) => ({
  title: SOLVENCY_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={SOLVENCY_DESCRIPTION[MarketType.Lend]} />
      <TooltipFormula formula={t`Solvency = (total assets − bad debt) ÷ total assets`} />
      {isHeader && <TooltipDescription text={SOLVENCY_DESCRIPTION[MarketType.Mint]} />}
    </TooltipWrapper>
  ),
})

export const solvencyCellTooltip = (type: MarketType) => ({
  title: SOLVENCY_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={SOLVENCY_DESCRIPTION[type]} />
    </TooltipWrapper>
  ),
})
