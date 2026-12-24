import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { Spacing } from '@ui/features/themes/design/0_primitives'
import { t } from '@ui/lib/i18n'
import { borderStyle } from '@ui/lib/mui'
import { useMarketActivity } from '../features/market-activity/hooks/useMarketActivity'
import { MarketActivityFilters } from '../features/market-activity/MarketActivityFilters'

const METRIC_CATEGORY = 'llamalend.marketActivity'

export const MarketActivityCard = () => {
  const { table, filters, metrics } = useMarketActivity()

  return (
    <Card size="small" data-testid="market-activity">
      <CardHeader title={t`Market activity`} />
      <ActivityTable
        table={table}
        emptyState={{ title: t`No market activity found.` }}
        errorState={{ title: t`Could not load market activity.` }}
      >
        <MetricsGrid
          variant="fill"
          sx={{ padding: Spacing[350], backgroundColor: t => t.design.Layer[1].Fill, borderBottom: borderStyle }}
        >
          <Metric
            category={METRIC_CATEGORY}
            testId="market-activity-soft-liquidation-borrowers"
            label={t`Borrowers in soft liquidation`}
            value={metrics.softLiquidationBorrowers}
            valueOptions={{ abbreviate: false, decimals: 0 }}
          />
          <Metric
            category={METRIC_CATEGORY}
            testId="market-activity-liquidations-7d"
            label={t`Liquidations (7d)`}
            value={metrics.liquidations7d}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
        <MarketActivityFilters {...filters} />
      </ActivityTable>
    </Card>
  )
}
