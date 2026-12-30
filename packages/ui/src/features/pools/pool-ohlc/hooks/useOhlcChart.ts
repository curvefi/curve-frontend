import type { Chain } from '@curvefi/prices-api'
import type { Address, Token } from '@primitives/address.utils'
import { useChartTimeSettings } from '@ui/features/candle-chart/hooks/useChartTimeSettings'
import { useDexChartList } from '@ui/features/candle-chart/hooks/useDexChartList'
import { useOhlcQueryAdapter, useStableOhlcAnchorEnd } from '@ui/features/candle-chart/hooks/useOhlcQueries'
import { getDexChartSelectionKey, useDexOhlcQuery } from '@ui/features/candle-chart/ohlc-chart.query'
import type { OhlcChartProps } from '@ui/features/candle-chart/OhlcChart'
import type { LpPriceOhlcDataFormatted } from '@ui/features/candle-chart/types'
import type { ConnectionProps } from '@ui/features/connect-wallet/ConnectWalletButton'
import { q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { Height } = SizesAndSpaces

type UseOhlcChartOptions = {
  chainId: number
  blockchainId: Chain | undefined
  poolAddress: Address
  poolTokens: Token[] | undefined
  nCoins: number | undefined
  userAddress: Address | undefined
} & ConnectionProps

const selectDexOhlcData = (page: { ohlcData: LpPriceOhlcDataFormatted[] }) => page.ohlcData

export const useOhlcChart = (
  { chainId, blockchainId, poolAddress, poolTokens, nCoins, ...connection }: UseOhlcChartOptions,
  enabled = true,
) => {
  const { timeOption, setTimeOption, chartInterval, timeUnit } = useChartTimeSettings()
  const { chartCombinations, selectChartList, selectedChart, selectedChartKey, setSelectedChart, flipChart } =
    useDexChartList({ coins: poolTokens, nCoins })

  const { anchorEnd, isAnchorEndReady } = useStableOhlcAnchorEnd(
    chainId,
    poolAddress,
    getDexChartSelectionKey(selectedChart),
    timeOption,
  )
  const chartQuery = useDexOhlcQuery({
    anchorEnd,
    blockchainId,
    chartSelection: selectedChart,
    interval: chartInterval,
    poolAddress,
    timeOption,
    units: timeUnit,
    enabled: enabled && isAnchorEndReady && chartCombinations != null,
  })
  const {
    isLoading: isQueryLoading,
    error,
    data: ohlcData,
    refetch,
    fetchMore,
  } = useOhlcQueryAdapter({ query: chartQuery, selectItems: selectDexOhlcData })
  const isLoading = !isAnchorEndReady || chartCombinations == null || isQueryLoading

  const ohlcChartProps: OhlcChartProps = {
    ...connection,
    hideCandleSeriesLabel: false,
    chartHeight: Height.chart.lg,
    series: q({ data: { ohlcData }, isLoading, error }),
    emptyState: { description: t`No OHLC data found. Data may be unavailable for this pool.` },
    selectChartList,
    selectedChartKey,
    timeOption,
    refetchPricesData: refetch,
    fetchMoreChartData: fetchMore,
  }

  return { chartCombinations, isLoading, setSelectedChart, setTimeOption, flipChart, ohlcChartProps }
}
