import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { CellContext } from '@tanstack/react-table'
import { InlineTableCell } from '@ui/components/InlineTableCell'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'
import { useIsMobile } from '@ui/hooks/useBreakpoints'
import { t } from '@ui/lib/i18n'
import { RowExpansionToggle } from '../../RowExpansionToggle'
import { UserPositionIndicator } from '../../UserPositionIndicator'
import { IndentBox } from '../IndentBox'
import { getActivityTableMeta } from '../table-meta'
import type { ActivityRow } from '../types'

export const ActivityActionCell = ({ row, table }: CellContext<CurveTableFeatures, ActivityRow>) => {
  const { action, address, deltas } = row.original
  const { userAddress } = getActivityTableMeta(table)
  const isUserActivity = address.toLowerCase() === userAddress?.toLowerCase()
  const isMobile = useIsMobile()

  const label = (
    <Typography variant="tableCellValue" color={action.color}>
      {action.label}
    </Typography>
  )

  // No expansion on mobile, and if it has deltas it needs an expander, otherwise it can be indented to align with the other rows.
  const content = isMobile ? (
    label
  ) : deltas.length > 1 ? (
    <RowExpansionToggle row={row}>{label}</RowExpansionToggle>
  ) : (
    <IndentBox>{label}</IndentBox>
  )

  if (!isUserActivity) return content

  return (
    <Stack direction="row">
      <UserPositionIndicator tooltipTitle={t`Your activity`} />
      <InlineTableCell>{content}</InlineTableCell>
    </Stack>
  )
}
