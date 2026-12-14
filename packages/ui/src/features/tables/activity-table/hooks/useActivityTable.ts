import type { PaginationState } from '@tanstack/react-table'
import { useCurveTable } from '@ui/features/tables/data-table.utils'
import { ACTIVITY_COLUMNS } from '../columns/columns.definitions'
import type { ActivityRow, ActivityTableMeta } from '../types'

/** Count identical events separately so inserting a different event cannot change their IDs. */
const getActivityRowIds = (rows: readonly ActivityRow[]) => {
  const occurrences = new Map<string, number>()

  return rows.map(({ txHash, timestamp, address, action, deltas }) => {
    const eventKey = JSON.stringify([
      txHash,
      timestamp,
      address,
      action.label,
      deltas.map(({ label, token, amount }) => [label, token?.address, amount]),
    ])
    const occurrence = occurrences.get(eventKey) ?? 0
    occurrences.set(eventKey, occurrence + 1)
    return `${eventKey}:${occurrence}`
  })
}

type PaginationOptions =
  { manualPagination?: false } | { manualPagination: true; state: { pagination: PaginationState } }

type ActivityTableOptions = Omit<Parameters<typeof useCurveTable<ActivityRow>>[0], 'columns' | 'getRowId' | 'meta'> &
  PaginationOptions & { meta: ActivityTableMeta }

export const useActivityTable = (options: ActivityTableOptions) => {
  const rowIds = getActivityRowIds(options.query.data ?? [])
  const pagePrefix = options.manualPagination ? `${options.state.pagination.pageIndex + 1}:` : ''

  return useCurveTable({
    ...options,
    columns: ACTIVITY_COLUMNS,
    getRowId: (_, index) => `${pagePrefix}${rowIds[index]}`,
  })
}
