import Stack from '@mui/material/Stack'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { usePoolActivityLiquidityTable } from '@ui/features/pools/pool-activity/hooks/usePoolActivityLiquidityTable'
import { usePoolActivitySwapsTable } from '@ui/features/pools/pool-activity/hooks/usePoolActivitySwapsTable'
import { ChartTab } from '@ui/features/pools/pool-ohlc/ChartTab'
import { useOhlcChart, type UseOhlcChartOptions } from '@ui/features/pools/pool-ohlc/hooks/useOhlcChart'
import { constQ } from '@ui/features/queries/util'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import type { ActivityDisplay } from '@ui/features/tables/activity-table/types'
import { t } from '@ui/lib/i18n'

const menu = [
  { value: 'chart', label: t`Chart`, component: ChartTab },
  {
    value: 'swaps',
    label: t`Swaps`,
    component: ({ swapsTable }: { swapsTable: ReturnType<typeof usePoolActivitySwapsTable> }) => (
      <ActivityTable
        table={swapsTable}
        emptyState={{ title: t`No swap data found.` }}
        errorState={{ title: t`Could not load swap data.` }}
      />
    ),
  },
  {
    value: 'liquidity',
    label: t`Liquidity`,
    component: ({ liquidityTable }: { liquidityTable: ReturnType<typeof usePoolActivityLiquidityTable> }) => (
      <ActivityTable
        table={liquidityTable}
        emptyState={{ title: t`No liquidity data found.` }}
        errorState={{ title: t`Could not load liquidity data.` }}
      />
    ),
  },
]

export const OhlcAndActivity = ({
  addressDisplay,
  ...props
}: UseOhlcChartOptions & { addressDisplay: ActivityDisplay }) => {
  const chart = useOhlcChart(props)
  const params = {
    chainId: props.chainId,
    blockchainId: props.blockchainId,
    poolAddress: props.pricesApiPoolData.address,
    userAddress: props.userAddress,
    addressDisplay,
  }
  const liquidityTable = usePoolActivityLiquidityTable({ ...params, poolTokens: constQ(props.pricesApiPoolData.coins) })
  const swapsTable = usePoolActivitySwapsTable(params)

  return (
    <Stack data-testid="pool-ohlc-and-activity">
      <Tabs menu={menu} params={{ chart, liquidityTable, swapsTable }} variant="contained" />
    </Stack>
  )
}
