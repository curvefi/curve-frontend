import { usePoolActivityLiquidityTable } from '@/dex/features/pool-activity/hooks/usePoolActivityLiquidityTable'
import { usePoolActivitySwapsTable } from '@/dex/features/pool-activity/hooks/usePoolActivitySwapsTable'
import { ChartTab } from '@/dex/features/pool-ohlc/ChartTab'
import { useOhlcChart } from '@/dex/features/pool-ohlc/hooks/useOhlcChart'
import { ChainId } from '@/dex/types/main.types'
import type { V2PoolDetails } from '@curvefi/prices-api/pools'
import Stack from '@mui/material/Stack'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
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
  chainId,
  pricesApiPoolData,
}: {
  chainId: ChainId
  pricesApiPoolData: V2PoolDetails
}) => {
  const chart = useOhlcChart({ chainId, pricesApiPoolData })
  const liquidityTable = usePoolActivityLiquidityTable()
  const swapsTable = usePoolActivitySwapsTable()

  return (
    <Stack>
      <Tabs menu={menu} params={{ chart, liquidityTable, swapsTable }} variant="contained" />
    </Stack>
  )
}
