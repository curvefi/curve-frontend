import Stack from '@mui/material/Stack'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { usePoolActivity } from '@ui/features/pools/pool-activity/hooks/usePoolActivity'
import { PoolActivityFilters } from '@ui/features/pools/pool-activity/PoolActivityFilters'
import { ChartTab } from '@ui/features/pools/pool-ohlc/ChartTab'
import { useOhlcChart, type UseOhlcChartOptions } from '@ui/features/pools/pool-ohlc/hooks/useOhlcChart'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import type { ActivityDisplay } from '@ui/features/tables/activity-table/types'
import { t } from '@ui/lib/i18n'

const menu = [
  { value: 'chart', label: t`Chart`, component: ChartTab },
  {
    value: 'activity',
    label: t`Pool activity`,
    component: ({ activityTable: { table, filters } }: { activityTable: ReturnType<typeof usePoolActivity> }) => (
      <ActivityTable
        table={table}
        emptyState={{ title: t`No pool activity found.` }}
        errorState={{ title: t`Could not load pool activity.` }}
      >
        <PoolActivityFilters {...filters} />
      </ActivityTable>
    ),
  },
]

export const OhlcAndActivity = ({
  addressDisplay,
  ...props
}: UseOhlcChartOptions & { addressDisplay: ActivityDisplay }) => {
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
      <Tabs menu={menu} params={{ chart, activityTable }} variant="contained" />
    </Stack>
  )
}
