import type { QueryProp } from '@ui/features/queries/util'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { t } from '@ui/lib/i18n'
import { useUserSupplyActivityTable } from './hooks/useUserSupplyActivityTable'
import type { ParsedUserSupplyEvent } from './hooks/useUserSupplyEvents'

export const UserSupplyEventsTable = ({ eventsQuery }: { eventsQuery: QueryProp<ParsedUserSupplyEvent[]> }) => (
  <ActivityTable
    table={useUserSupplyActivityTable(eventsQuery)}
    emptyState={{ title: t`No events found` }}
    errorState={{ title: t`Could not load events` }}
  />
)
