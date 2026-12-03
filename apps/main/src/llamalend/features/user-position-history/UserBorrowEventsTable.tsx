import type { QueryProp } from '@ui/features/queries/util'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { t } from '@ui/lib/i18n'
import { useUserBorrowActivityTable } from './hooks/useUserBorrowActivityTable'
import type { ParsedUserBorrowEvent } from './hooks/useUserBorrowEvents'

export const UserBorrowEventsTable = ({ eventsQuery }: { eventsQuery: QueryProp<ParsedUserBorrowEvent[]> }) => (
  <ActivityTable
    table={useUserBorrowActivityTable(eventsQuery)}
    emptyState={{ title: t`No events found` }}
    errorState={{ title: t`Could not load events` }}
  />
)
