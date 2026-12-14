import { createAppColumnHelper } from '@ui/features/tables/data-table.utils'
import { ActivityActionCell } from '../cells/ActivityActionCell'
import { ActivityAddressCell } from '../cells/ActivityAddressCell'
import { ActivityTimeCell } from '../cells/ActivityTimeCell'
import { ActivityUsdValueCell } from '../cells/ActivityUsdValueCell'
import { TokenDeltaAmountCell } from '../cells/TokenDeltaAmountCell'
import { IndentBox } from '../IndentBox'
import { getActivityTableMeta } from '../table-meta'
import type { ActivityRow } from '../types'
import { ActivityColumnId } from './columns.enum'
import { ACTIVITY_TITLES } from './columns.titles'

const columnHelper = createAppColumnHelper<ActivityRow>()

export const ACTIVITY_COLUMNS = columnHelper.columns([
  columnHelper.display({
    id: ActivityColumnId.Action,
    header: () => <IndentBox>{ACTIVITY_TITLES[ActivityColumnId.Action]}</IndentBox>,
    cell: ActivityActionCell,
  }),
  columnHelper.display({
    id: ActivityColumnId.Value,
    header: ACTIVITY_TITLES[ActivityColumnId.Value],
    cell: ({
      row: {
        original: { deltas, timestamp, valueUsd },
      },
    }) =>
      valueUsd !== undefined && (
        <ActivityUsdValueCell amount={deltas[0]?.amount} amountUsd={valueUsd} timestamp={timestamp} />
      ),
    meta: { type: 'numeric' },
  }),
  columnHelper.display({
    id: ActivityColumnId.Amount,
    header: ACTIVITY_TITLES[ActivityColumnId.Amount],
    cell: ({ row, table }) => (
      <TokenDeltaAmountCell blockchainId={getActivityTableMeta(table).blockchainId} deltas={row.original.deltas} />
    ),
    meta: { type: 'numeric' },
  }),
  columnHelper.display({
    id: ActivityColumnId.Address,
    header: ACTIVITY_TITLES[ActivityColumnId.Address],
    cell: ActivityAddressCell,
    meta: { type: 'numeric' },
  }),
  columnHelper.display({
    id: ActivityColumnId.Time,
    header: ACTIVITY_TITLES[ActivityColumnId.Time],
    cell: ActivityTimeCell,
    meta: { type: 'numeric' },
  }),
])
