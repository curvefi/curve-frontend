import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { MarketSupplyRows } from './AvailableLiquidityTooltip'

const UTILIZATION_TITLE = t`Utilization`

const UtilizationDescription = () => (
  <TooltipDescription
    text={t`Share of supply that is borrowed. Higher utilization reduces available liquidity and, in lend markets, raises Borrow APR.`}
  />
)

export const utilizationTooltip = () => ({
  title: UTILIZATION_TITLE,
  body: (
    <TooltipWrapper>
      <UtilizationDescription />
      <TooltipFormula formula={t`Utilization = total borrowed ÷ total supplied (mint: ÷ debt ceiling)`} />
    </TooltipWrapper>
  ),
})

export const utilizationCellTooltip = (market: LlamaMarket) => ({
  title: UTILIZATION_TITLE,
  body: (
    <TooltipWrapper>
      <UtilizationDescription />
      <MarketSupplyRows market={market} />
    </TooltipWrapper>
  ),
})
