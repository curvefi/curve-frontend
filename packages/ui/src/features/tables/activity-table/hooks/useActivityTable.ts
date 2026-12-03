import { maybe } from '@primitives/objects.utils'
import type { PaginationState } from '@tanstack/react-table'
import { useCurveTable } from '@ui/features/tables/data-table.utils'
import { ACTIVITY_COLUMNS } from '../columns/columns.definitions'
import type { ActivityRow, ActivityTableMeta } from '../types'

/** Keep expansion tied to the event when a result changes at the same row position. */
export const getActivityRowId = ({ chainId, txHash, timestamp, address, action, deltas }: ActivityRow, index: number) =>
  JSON.stringify([
    chainId,
    txHash,
    timestamp,
    address,
    action.label,
    deltas.map(({ label, token, amount }) => [label, token?.address, amount]),
    index,
  ])

type PaginationOptions =
  { manualPagination?: false } | { manualPagination: true; state: { pagination: PaginationState } }

type ActivityTableOptions = Omit<Parameters<typeof useCurveTable<ActivityRow>>[0], 'columns' | 'getRowId' | 'meta'> &
  PaginationOptions & { meta: ActivityTableMeta }

export const useActivityTable = (options: ActivityTableOptions) =>
  useCurveTable({
    ...options,
    columns: ACTIVITY_COLUMNS,
    getRowId:
      maybe(
        options.manualPagination ? options.state.pagination.pageIndex : undefined,
        page => (row: ActivityRow, index: number) => `${page + 1}:${getActivityRowId(row, index)}`,
      ) ?? getActivityRowId,
  })
