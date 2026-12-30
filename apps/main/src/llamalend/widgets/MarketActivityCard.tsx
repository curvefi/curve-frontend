import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { t } from '@ui/lib/i18n'
import { useMarketActivity } from '../features/market-activity/hooks/useMarketActivity'
import { MarketActivityFilters } from '../features/market-activity/MarketActivityFilters'

export const MarketActivityCard = () => {
  const { table, filters } = useMarketActivity()

  return (
    <Card size="small" data-testid="market-activity">
      <CardHeader title={t`Market activity`} />
      <ActivityTable
        table={table}
        emptyState={{ title: t`No market activity found.` }}
        errorState={{ title: t`Could not load market activity.` }}
      >
        <MarketActivityFilters {...filters} />
      </ActivityTable>
    </Card>
  )
}
