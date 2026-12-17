import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { MarketSupplyRows } from './AvailableLiquidityTooltip'

export const UTILIZATION_TITLE = t`Utilization`

export const UtilizationTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`Share of supply that is borrowed. Higher utilization raises Borrow APR and reduces available liquidity.`}
    />
    <TooltipFormula formula={t`Utilization = total borrowed ÷ total supplied (mint: ÷ debt ceiling)`} />
  </TooltipWrapper>
)

export const utilizationTooltip = () => ({ title: UTILIZATION_TITLE, body: <UtilizationTooltipContent /> })

/** A table cell shows the rows only: the column header holds the definition */
export const utilizationCellTooltip = (market: LlamaMarket) => ({
  title: UTILIZATION_TITLE,
  body: (
    <TooltipWrapper>
      <MarketSupplyRows market={market} />
    </TooltipWrapper>
  ),
})
