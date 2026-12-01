import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Row } from '@tanstack/react-table'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'
import { useIsMobile } from '@ui/hooks/useBreakpoints'
import { RowExpansionToggle } from '../../RowExpansionToggle'
import { IndentBox } from '../IndentBox'
import type { ActivityRow } from '../types'

export const ActivityActionCell = ({ row }: { row: Row<CurveTableFeatures, ActivityRow> }) => {
  const { action, deltas } = row.original
  const isMobile = useIsMobile()
  const actionLabel = (
    <Typography component="span" variant="tableCellValue" color={action.color}>
      {action.label}
    </Typography>
  )

  // 'In soft liquidation' appears in orange beneath the action when the API flags the position as such.
  // It's displayed as a warning, or position status, because the activity endpoint doesn’t provide a separate soft-liquidation event.
  // This is a temporary solution to unblock further development, we'll need to replace this with a better status indicator.
  // It's also a general 'warning' string, because the ActivityRow type is very generic and doesn't know about the specific domain context of the event.
  const label = action.warning ? (
    <Stack component="span">
      {actionLabel}
      <Typography component="span" variant="tableCellSupport" color="warning">
        {action.warning}
      </Typography>
    </Stack>
  ) : (
    actionLabel
  )

  if (isMobile) return label

  return deltas.length > 1 ? <RowExpansionToggle row={row}>{label}</RowExpansionToggle> : <IndentBox>{label}</IndentBox>
}
