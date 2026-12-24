import Stack from '@mui/material/Stack'
import type { Amount } from '@primitives/decimal.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { usePoolActivity } from '@ui/features/pools/pool-activity/hooks/usePoolActivity'
import { PoolActivityFilters } from '@ui/features/pools/pool-activity/PoolActivityFilters'
import { ChartTab } from '@ui/features/pools/pool-ohlc/ChartTab'
import { useOhlcChart, type UseOhlcChartOptions } from '@ui/features/pools/pool-ohlc/hooks/useOhlcChart'
import type { QueryProp } from '@ui/features/queries/util'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import type { ActivityDisplay } from '@ui/features/tables/activity-table/types'
import { Spacing } from '@ui/features/themes/design/0_primitives'
import { t } from '@ui/lib/i18n'
import { borderStyle } from '@ui/lib/mui'

type ActivityTabProps = { activityTable: ReturnType<typeof usePoolActivity>; volume24h: QueryProp<Amount> }

const menu = [
  { value: 'chart', label: t`Chart`, component: ChartTab },
  {
    value: 'activity',
    label: t`Pool activity`,
    component: ({ activityTable: { table, filters }, volume24h }: ActivityTabProps) => (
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
            sx={{ gap: Spacing[100] }}
          />
        </MetricsGrid>
        <PoolActivityFilters {...filters} />
      </ActivityTable>
    ),
  },
]

export const OhlcAndActivity = ({
  addressDisplay,
  volume24h,
  ...props
}: UseOhlcChartOptions & { addressDisplay: ActivityDisplay; volume24h: QueryProp<Amount> }) => {
  const chart = useOhlcChart(props)
  const activityTable = usePoolActivity({
    chainId: props.chainId,
    blockchainId: props.blockchainId,
    poolAddress: props.pricesApiPoolData.address,
    poolTokens: props.pricesApiPoolData.coins,
    userAddress: props.userAddress,
    addressDisplay,
  })

  return (
    <Stack data-testid="pool-ohlc-and-activity">
      <Tabs menu={menu} params={{ chart, activityTable, volume24h }} variant="contained" />
    </Stack>
  )
}
