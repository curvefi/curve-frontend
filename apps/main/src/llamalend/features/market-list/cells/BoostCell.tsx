import type { LlamaMarketRow } from '@/llamalend/queries/market-list/llama-market-stats'
import { boostCellTooltip } from '@/llamalend/tooltips/rates.tooltip'
import Typography from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import type { CellContext } from '@tanstack/react-table'
import { Tooltip } from '@ui/components/Tooltip'
import { WithWrapper } from '@ui/components/WithWrapper'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'

export const BoostCell = ({ getValue }: CellContext<CurveTableFeatures, LlamaMarketRow, number>) => (
  <WithWrapper Wrapper={Tooltip} shouldWrap={getValue()} clickable {...boostCellTooltip()} placement="top">
    <Typography variant="tableCellValue" color="textPrimary" sx={{ textAlign: 'right' }}>
      {formatNumber(getValue(), 'multiplier')}
    </Typography>
  </WithWrapper>
)
