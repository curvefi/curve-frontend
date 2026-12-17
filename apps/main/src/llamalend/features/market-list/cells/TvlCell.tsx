import type { LlamaMarketRow } from '@/llamalend/queries/market-list/llama-market-stats'
import { tvlCellTooltip } from '@/llamalend/tooltips/TvlTooltip'
import type { CellContext } from '@tanstack/react-table'
import { Tooltip } from '@ui/components/Tooltip'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'
import { CompactUsdCell } from './CompactUsdCell'

export const TvlCell = ({ row, ...ctx }: CellContext<CurveTableFeatures, LlamaMarketRow, number>) => (
  <Tooltip {...tvlCellTooltip(row.original)} placement="top">
    <span>
      <CompactUsdCell row={row} {...ctx} />
    </span>
  </Tooltip>
)
