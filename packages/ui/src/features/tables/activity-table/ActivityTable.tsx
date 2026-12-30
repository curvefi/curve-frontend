import type { RowBreakdownConfig } from '@ui/features/tables/DataRow'
import { DataTable, DataTableProps } from '@ui/features/tables/DataTable'
import { ActivityExpandedPanel } from './ActivityExpandedPanel'
import { ActivityUsdValueCell } from './cells/ActivityUsdValueCell'
import { BreakdownActionLabelCell } from './cells/BreakdownActionLabelCell'
import { TokenDeltaAmountCell } from './cells/TokenDeltaAmountCell'
import { ActivityColumnId } from './columns/columns.enum'
import { getActivityTableMeta } from './table-meta'
import type { ActivityRow, ActivityTableMeta, ActivityTokenDelta } from './types'
import { getActivityDeltaKey } from './utils'

const getActivityBreakdown = ({
  blockchainId,
  userAddress,
}: ActivityTableMeta): RowBreakdownConfig<ActivityRow, ActivityTokenDelta> => ({
  getItems: ({ deltas }) => deltas,
  getItemKey: ({ label, token }, index) => getActivityDeltaKey(label, token?.address, index),
  cells: {
    [ActivityColumnId.Action]: ({ label }, { address }) => (
      <BreakdownActionLabelCell label={label} isUserActivity={address.toLowerCase() === userAddress?.toLowerCase()} />
    ),
    [ActivityColumnId.Value]: ({ amount, amountUsd }, { timestamp }) =>
      // Allow amountUsd to be null for the 'processing' state
      amountUsd !== undefined && <ActivityUsdValueCell amount={amount} amountUsd={amountUsd} timestamp={timestamp} />,
    [ActivityColumnId.Amount]: delta => <TokenDeltaAmountCell blockchainId={blockchainId} deltas={[delta]} />,
  },
})

export const ActivityTable = ({
  table,
  emptyState,
  errorState,
  children,
}: Pick<DataTableProps<ActivityRow>, 'table' | 'emptyState' | 'errorState' | 'children'>) => (
  <DataTable
    category="scrollable"
    table={table}
    emptyState={emptyState}
    errorState={errorState}
    rowBreakdown={getActivityBreakdown(getActivityTableMeta(table))}
    expandedPanel={{ Body: ActivityExpandedPanel }}
  >
    {children}
  </DataTable>
)
