import type { LlamaMarketRow } from '@/llamalend/queries/market-list/llama-market-stats'
import { utilizationCellTooltip } from '@/llamalend/tooltips/UtilizationTooltip'
import Stack from '@mui/material/Stack'
import { formatNumber } from '@primitives/number.utils'
import type { CellContext } from '@tanstack/react-table'
import { LinearProgress } from '@ui/components/LinearProgress'
import { Tooltip } from '@ui/components/Tooltip'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { Spacing } = SizesAndSpaces

export const UtilizationCell = ({ row, getValue }: CellContext<CurveTableFeatures, LlamaMarketRow, number>) => (
  <Tooltip clickable {...utilizationCellTooltip(row.original)} placement="top">
    <Stack sx={{ gap: Spacing.xs }}>
      {formatNumber(getValue(), 'percent.rate')}
      <LinearProgress percent={getValue()} size="medium" />
    </Stack>
  </Tooltip>
)
