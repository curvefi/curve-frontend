import type { ComponentProps, ComponentType } from 'react'
import type { LlamaMarketRow } from '@/llamalend/queries/market-list/llama-market-stats'
import Box from '@mui/material/Box'
import type { CellContext } from '@tanstack/react-table'
import { Tooltip } from '@ui/components/Tooltip'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'

type CellTooltip = Pick<ComponentProps<typeof Tooltip>, 'title' | 'body'>

/**
 * A cell that shows a tooltip on hover, built from its row.
 * It explains the cell with its own values: the formula stays in the column header.
 */
export const withCellTooltip =
  <TValue,>(
    getTooltip: (row: LlamaMarketRow) => CellTooltip,
    Cell: ComponentType<CellContext<CurveTableFeatures, LlamaMarketRow, TValue>>,
  ) =>
  (props: CellContext<CurveTableFeatures, LlamaMarketRow, TValue>) => (
    <Tooltip {...getTooltip(props.row.original)} placement="top">
      <Box>
        <Cell {...props} />
      </Box>
    </Tooltip>
  )
