import { usePoolActivityLiquidityTable } from '@/dex/features/pool-activity/hooks/usePoolActivityLiquidityTable'
import { usePoolActivitySwapsTable } from '@/dex/features/pool-activity/hooks/usePoolActivitySwapsTable'
import { LiquidityTab } from '@/dex/features/pool-activity/LiquidityTab'
import { SwapsTab } from '@/dex/features/pool-activity/SwapsTab'
import { ChartTab } from '@/dex/features/pool-ohlc/ChartTab'
import { useOhlcChart, type UseOhlcChartArgs } from '@/dex/features/pool-ohlc/hooks/useOhlcChart'
import Stack from '@mui/material/Stack'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { constQ } from '@ui/features/queries/util'
import type { ActivityDisplay } from '@ui/features/tables/activity-table/types'
import { t } from '@ui/lib/i18n'

const menu = [
  { value: 'chart', label: t`Chart`, component: ChartTab },
  { value: 'swaps', label: t`Swaps`, component: SwapsTab },
  { value: 'liquidity', label: t`Liquidity`, component: LiquidityTab },
]

export const OhlcAndActivity = ({
  addressDisplay,
  ...props
}: UseOhlcChartArgs & { addressDisplay: ActivityDisplay }) => {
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
    <Stack>
      <Tabs menu={menu} params={{ chart, liquidityTable, swapsTable }} variant="contained" />
    </Stack>
  )
}
