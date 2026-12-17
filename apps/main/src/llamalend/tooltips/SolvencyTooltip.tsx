import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const SOLVENCY_TITLE = t`Market solvency`

export const SolvencyTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription text={t`Share of lender deposits still backed after bad debt.`} />
    <TooltipFormula formula={t`Solvency = (total assets − bad debt) ÷ total assets`} />
    <TooltipDescription text={t`Mint markets take no lender deposits, so they show no solvency.`} />
  </TooltipWrapper>
)

export const solvencyTooltip = () => ({ title: SOLVENCY_TITLE, body: <SolvencyTooltipContent /> })
