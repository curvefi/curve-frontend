import { getSupplyRate } from '@/llamalend/llama.utils'
import type { LlamaMarketRow } from '@/llamalend/queries/market-list/llama-market-stats'
import { AvailableLiquidityTooltipContent } from '@/llamalend/tooltips/AvailableLiquidityTooltip'
import { BorrowAprTooltipContent } from '@/llamalend/tooltips/BorrowAprTooltip'
import { CollateralBorrowTooltipContent } from '@/llamalend/tooltips/CollateralBorrowTooltip'
import { solvencyCellTooltip, SolvencyTooltipContent } from '@/llamalend/tooltips/SolvencyTooltip'
import { SupplyApyTooltipContent } from '@/llamalend/tooltips/SupplyApyTooltip'
import { UtilizationTooltipContent } from '@/llamalend/tooltips/UtilizationTooltip'
import { createAppColumnHelper } from '@ui/features/tables/data-table.utils'
import { rangeFilterFn } from '@ui/features/tables/filters'
import { LiquidityUsdCell } from '../cells/LiquidityUsdCell'
import { MarketTitleCell } from '../cells/MarketTitleCell'
import { RateCell } from '../cells/RateCell/RateCell'
import { SolvencyCell } from '../cells/SolvencyCell'
import { UtilizationCell } from '../cells/UtilizationCell'
import { withCellTooltip } from '../cells/withCellTooltip'
import { MARKET_TITLES } from './column.titles'
import { MarketColumnId } from './columns.enum'
import type { defineMarketTable } from './market-table'

export const columnHelper = createAppColumnHelper<LlamaMarketRow>()

export type MarketTable = ReturnType<typeof defineMarketTable<ReturnType<typeof columnHelper.columns>[number]>>

export const assetsColumn = columnHelper.accessor(
  ({ assets }) => `${assets.collateral.symbol.toLowerCase()}•${assets.borrowed.symbol.toLowerCase()}`,
  {
    id: MarketColumnId.Assets,
    header: MARKET_TITLES[MarketColumnId.Assets],
    cell: MarketTitleCell,
    meta: { tooltip: { title: MARKET_TITLES[MarketColumnId.Assets], body: <CollateralBorrowTooltipContent /> } },
    enableSorting: false,
    enableHiding: false,
  },
)

export const borrowRateColumn = columnHelper.accessor('rates.borrowApr', {
  id: MarketColumnId.BorrowRate,
  header: MARKET_TITLES[MarketColumnId.BorrowRate],
  cell: RateCell,
  meta: {
    type: 'numeric',
    unit: 'percentage',
    tooltip: { title: MARKET_TITLES[MarketColumnId.BorrowRate], body: <BorrowAprTooltipContent /> },
  },
  sortUndefined: 'last',
  filterFn: rangeFilterFn,
})

export const supplyRateColumn = columnHelper.accessor(({ rates }) => getSupplyRate(rates), {
  id: MarketColumnId.SupplyRate,
  header: MARKET_TITLES[MarketColumnId.SupplyRate],
  cell: RateCell,
  meta: {
    type: 'numeric',
    tooltip: { title: MARKET_TITLES[MarketColumnId.SupplyRate], body: <SupplyApyTooltipContent /> },
  },
  sortUndefined: 'last',
})

export const liquidityUsdColumn = columnHelper.accessor('liquidityUsd', {
  id: MarketColumnId.LiquidityUsd,
  header: MARKET_TITLES[MarketColumnId.LiquidityUsd],
  cell: LiquidityUsdCell,
  meta: {
    type: 'numeric',
    unit: 'dollar',
    tooltip: { title: MARKET_TITLES[MarketColumnId.LiquidityUsd], body: <AvailableLiquidityTooltipContent /> },
  },
  filterFn: rangeFilterFn,
})

export const utilizationColumn = columnHelper.accessor('utilizationPercent', {
  id: MarketColumnId.UtilizationPercent,
  header: MARKET_TITLES[MarketColumnId.UtilizationPercent],
  cell: UtilizationCell,
  meta: {
    type: 'numeric',
    unit: 'percentage',
    tooltip: { title: MARKET_TITLES[MarketColumnId.UtilizationPercent], body: <UtilizationTooltipContent /> },
  },
  filterFn: rangeFilterFn,
})

export const solvencyColumn = columnHelper.accessor(
  // Normalize null to undefined so sortUndefined places missing solvency values last
  ({ solvencyPercent }) => solvencyPercent ?? undefined,
  {
    id: MarketColumnId.SolvencyPercent,
    header: MARKET_TITLES[MarketColumnId.SolvencyPercent],
    cell: withCellTooltip(({ type }) => solvencyCellTooltip(type), SolvencyCell),
    meta: {
      type: 'numeric',
      unit: 'percentage',
      tooltip: { title: MARKET_TITLES[MarketColumnId.SolvencyPercent], body: <SolvencyTooltipContent /> },
      defaultHidden: true,
    },
    sortUndefined: 'last',
  },
)
