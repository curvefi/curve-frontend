import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import type { ReactTable, RowData } from '@tanstack/react-table'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'
import { TablePagination } from '@ui/features/tables/TablePagination'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { ButtonSize } = SizesAndSpaces

/**
 * Frame every Insights table shares: filters on top, rows scrolling in a fixed height, pages always in reach below.
 * shortcut: hides the pagination DataTable puts at the end of the rows; pin it in DataTable itself before shipping,
 * so the market and pool activity tables get it too.
 */
export const PagedTable = <TData extends RowData>({
  table,
  filters,
  children,
}: {
  table: ReactTable<CurveTableFeatures, TData>
  filters: ReactNode
  /** A DataTable with category "scrollable", which sets the fixed height */
  children: ReactNode
}) => (
  <Stack sx={{ backgroundColor: t => t.design.Layer[1].Fill }}>
    {filters}
    <Box sx={{ '& tfoot': { display: 'none' } }}>{children}</Box>
    {/* Also shown for a single page, so the table keeps its height while filtering */}
    <Stack
      component="nav"
      aria-label={t`Table pages`}
      sx={{
        minHeight: ButtonSize.sm,
        justifyContent: 'center',
        borderTop: t => `1px solid ${t.design.Layer[1].Outline}`,
      }}
    >
      <TablePagination table={table} />
    </Stack>
  </Stack>
)
