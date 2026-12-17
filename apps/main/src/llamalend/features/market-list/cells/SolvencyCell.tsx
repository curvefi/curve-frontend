import { SOLVENCY_THRESHOLDS } from '@/llamalend/markets.constants'
import type { LlamaMarketRow } from '@/llamalend/queries/market-list/llama-market-stats'
import Typography, { TypographyProps } from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import { type Nullish, maybe, objectKeys } from '@primitives/objects.utils'
import type { CellContext } from '@tanstack/react-table'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'

const SOLVENCY_COLORS: Record<keyof typeof SOLVENCY_THRESHOLDS, TypographyProps['color']> = {
  solvent: 'textPrimary',
  low: 'warning',
  insolvent: 'error',
}

const getSolvencyColor = (value: number | Nullish): TypographyProps['color'] =>
  SOLVENCY_COLORS[
    maybe(value, v => objectKeys(SOLVENCY_THRESHOLDS).find(t => v >= SOLVENCY_THRESHOLDS[t])) ?? 'solvent'
  ]

/** Solvency has no row data to break down: the column header holds the definition */
export const SolvencyCell = ({ getValue }: CellContext<CurveTableFeatures, LlamaMarketRow, number | undefined>) => (
  <Typography variant="tableCellValue" color={getSolvencyColor(getValue())}>
    {formatNumber(getValue(), 'percent.value')}
  </Typography>
)
