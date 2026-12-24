import type { Amount } from '@primitives/decimal.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import type { QueryProp } from '@ui/features/queries/util'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { Spacing } from '@ui/features/themes/design/0_primitives'
import { t } from '@ui/lib/i18n'
import { borderStyle } from '@ui/lib/mui'
import type { usePoolActivity } from './hooks/usePoolActivity'
import { PoolActivityFilters } from './PoolActivityFilters'

type PoolActivityProps = { activityTable: ReturnType<typeof usePoolActivity>; volume24h: QueryProp<Amount> }

export const PoolActivity = ({ activityTable: { table, filters }, volume24h }: PoolActivityProps) => (
  <ActivityTable
    table={table}
    emptyState={{ title: t`No pool activity found.` }}
    errorState={{ title: t`Could not load pool activity.` }}
  >
    <MetricsGrid
      variant="fill"
      sx={{ padding: Spacing[350], backgroundColor: t => t.design.Layer[1].Fill, borderBottom: borderStyle }}
    >
      <Metric
        category="dex.poolActivity"
        testId="pool-activity-volume"
        label={t`24h volume`}
        value={volume24h}
        valueOptions={{ unit: 'dollar' }}
      />
    </MetricsGrid>
    <PoolActivityFilters {...filters} />
  </ActivityTable>
)
