import { type ReactNode, useCallback, useMemo, useState } from 'react'
import { BandsChart } from '@/llamalend/features/bands-chart/BandsChart'
import { useBandsChartPalette } from '@/llamalend/features/bands-chart/hooks/useBandsChartPalette'
import { isUserBand } from '@/llamalend/features/bands-chart/hooks/useProcessedBandsData'
import type { ChartDataPoint } from '@/llamalend/features/bands-chart/types'
import { useMarketContext } from '@/llamalend/features/market-context'
import type { LlammaOhlcChartMode } from '@/llamalend/hooks/useLlammaOhlcChartStateModel'
import { useNewLlamalendHealth } from '@evm-ui/hooks/useFeatureFlags'
import { MarketRateType } from '@evm-ui/types/market'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Stack from '@mui/material/Stack'
import type { Amount } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { notFalsy } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import { OhlcChart, type OhlcChartProps } from '@ui/features/candle-chart/OhlcChart'
import type { TimeOption } from '@ui/features/candle-chart/types'
import { TIME_OPTIONS } from '@ui/features/charts/chart.utils'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartHeader, type ChartSelections } from '@ui/features/charts/ChartHeader'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { type LegendItem } from '@ui/features/charts/LegendSet'
import { ToggleBandsChartButton } from '@ui/features/charts/ToggleBandsChartButton'
import { fallbackQ, mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { useBandsChartVisible } from '@ui/features/storage/useLocalStorage'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import type { TabItem } from '@ui/hooks/useTabs'
import { decimal } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { getTokenPairUnit } from '@ui/lib/tokens'
import { useMarketActivityBorrowEventsTable } from '../features/market-activity/hooks/useMarketActivityBorrowEventsTable'
import { useMarketActivitySupplyEventsTable } from '../features/market-activity/hooks/useMarketActivitySupplyEventsTable'
import { useMarketActivitySwapsTable } from '../features/market-activity/hooks/useMarketActivitySwapsTable'
import type { MarketBorrowActivityProps, MarketSupplyActivityProps } from '../features/market-activity/types'
import { useMarketOraclePrice } from '../queries/market/market-oracle-price.query'
import { useMarketPrice } from '../queries/market/market-price.query'

const { Spacing } = SizesAndSpaces

const METRIC_CATEGORY = 'llamalend.marketCharts'
const LEGACY_SOFT_LIQUIDATION_DESCRIPTION = t`Above the liquidation threshold, health mostly follows price (and slowly declines from interest). In the liquidation range, health drops on any price movement as collateral is worn down inside the bands.`
const SOFT_LIQUIDATION_DESCRIPTION = t`Above the liquidation range, health follows the price. In the liquidation range, health stays at 1.00 and the liquidation buffer drops on any price movement as collateral is worn down inside the bands.`
const PRICE_VALUE_OPTIONS = { abbreviate: false, formatter: (value: Amount) => formatNumber(value, 'token.precise') }

// Ignore tiny floating-point jitter from chart autoscale updates.
// This keeps the layout from re-rendering when the visible range is effectively unchanged.
const VISIBLE_PRICE_RANGE_CHANGE_TOLERANCE = 1e-8
const hasVisiblePriceRangeChanged = (previous: { min: number; max: number }, next: { min: number; max: number }) =>
  Math.max(Math.abs(previous.min - next.min), Math.abs(previous.max - next.max)) >= VISIBLE_PRICE_RANGE_CHANGE_TOLERANCE

const useMarketTokenPair = () => {
  const { apiMarket, marketQuery, tokens } = useMarketContext()
  const symbols = [tokens.collateralToken?.symbol, tokens.borrowToken?.symbol] as const
  const isMarketLoading = symbols.some(symbol => !symbol) && (marketQuery.isLoading || apiMarket.isLoading)
  return { tokenPair: isMarketLoading ? undefined : getTokenPairUnit(symbols), isMarketLoading }
}

type ActivityProp = {
  [MarketRateType.Borrow]: MarketBorrowActivityProps
  [MarketRateType.Supply]: MarketSupplyActivityProps
}
type ChartAndActivityLayoutProps = {
  chart: {
    chartMode: LlammaOhlcChartMode | undefined
    isLoading: boolean
    selectedChartKey: string | undefined
    setTimeOption: (option: TimeOption) => void
    legendSets: LegendItem[]
    ohlcChartProps: OhlcChartProps & { selectChartList: ChartSelections[] }
  }
  bands: QueryProp<ChartDataPoint[]>
  activity: MarketBorrowActivityProps
}

const SwapsTab = ({ activity }: { activity: MarketBorrowActivityProps }) => (
  <ActivityTable
    table={useMarketActivitySwapsTable(activity)}
    emptyState={{ title: t`No swap data found.` }}
    errorState={{ title: t`Could not load swap data.` }}
  />
)
const BorrowEventsTab = ({ activity }: { activity: MarketBorrowActivityProps }) => (
  <ActivityTable
    table={useMarketActivityBorrowEventsTable(activity)}
    emptyState={{ title: t`No borrow activity data found.` }}
    errorState={{ title: t`Could not load borrow activity data.` }}
  />
)
const SupplyEventsTab = ({ activity }: { activity: MarketSupplyActivityProps }) => (
  <ActivityTable
    table={useMarketActivitySupplyEventsTable(activity)}
    emptyState={{ title: t`No supply activity data found.` }}
    errorState={{ title: t`Could not load supply activity data.` }}
  />
)

type MarketActivityTabsParams<T extends MarketRateType> = { activity: ActivityProp[T] }

const MARKET_ACTIVITY_MENU: {
  [K in MarketRateType]: readonly Omit<TabItem<string, MarketActivityTabsParams<K>>, 'subTabs'>[]
} = {
  [MarketRateType.Borrow]: [
    { value: 'trades', label: t`Swaps`, component: SwapsTab },
    { value: 'events', label: t`Activity`, component: BorrowEventsTab },
  ],
  [MarketRateType.Supply]: [{ value: 'events', label: t`Activity`, component: SupplyEventsTab }],
}

const LEGACY_CHART_AND_ACTIVITY_MENU = [
  {
    value: 'chart',
    label: t`Chart`,
    component: ({ chart, bands }: ChartAndActivityLayoutProps) => (
      <LegacyMarketPriceChartLayout chart={chart} bands={bands} />
    ),
  },
  { value: 'trades', label: t`Swaps`, component: SwapsTab },
  { value: 'events', label: t`Activity`, component: BorrowEventsTab },
]

const ActivityTabsContent = ({ children }: { children: ReactNode }) => (
  <Stack sx={{ backgroundColor: t => t.design.Layer[1].Fill }}>{children}</Stack>
)

const ActivityTabsCard = ({ children }: { children: ReactNode }) => <Card size="small">{children}</Card>

const MarketPriceMetrics = () => {
  const { chainId, marketId, apiMarket, tokens } = useMarketContext()
  const valueOptions = {
    ...PRICE_VALUE_OPTIONS,
    unit: {
      symbol: getTokenPairUnit([tokens.collateralToken?.symbol, tokens.borrowToken?.symbol]),
      position: 'suffix' as const,
    },
  }

  return (
    <MetricsGrid variant="fill">
      <Metric
        category={METRIC_CATEGORY}
        label={t`Oracle price`}
        labelTooltip={{
          title: t`The price source that determines your collateral value, health, and when your position moves toward soft liquidation.`,
        }}
        value={fallbackQ(
          q(useMarketOraclePrice({ chainId, marketId })),
          mapQuery(apiMarket, m => decimal(m?.oraclePrice)),
        )}
        valueOptions={valueOptions}
        testId="market-price-chart-oracle-metric"
      />
      <Metric
        category={METRIC_CATEGORY}
        label={t`Current price`}
        labelTooltip={{
          title: t`The current price of the collateral token in the LLAMMA, which may differ from the oracle price.`,
        }}
        value={fallbackQ(
          q(useMarketPrice({ chainId, marketId })),
          mapQuery(apiMarket, m => m?.ammPrice || undefined),
        )}
        valueOptions={valueOptions}
        testId="market-price-chart-current-metric"
      />
    </MetricsGrid>
  )
}

export const MarketActivityLayout = <T extends MarketRateType>({
  rateType,
  activity,
}: {
  rateType: T
  activity: ActivityProp[NoInfer<T>]
}) => (
  <Stack
    data-testid={
      { [MarketRateType.Borrow]: 'market-activity', [MarketRateType.Supply]: 'market-supply-activity' }[rateType]
    }
  >
    <Tabs
      menu={MARKET_ACTIVITY_MENU[rateType]}
      params={{ activity }}
      variant="contained"
      ContentWrapper={ActivityTabsCard}
    />
  </Stack>
)

export const MarketPriceChartLayout = ({ chart, bands }: Pick<ChartAndActivityLayoutProps, 'chart' | 'bands'>) => {
  const { tokenPair, isMarketLoading } = useMarketTokenPair()
  const {
    tokens: { collateralToken, borrowToken },
  } = useMarketContext()
  const [isBandsVisible, setIsBandsVisible] = useBandsChartVisible()
  const toggleBandsVisible = useCallback(() => setIsBandsVisible(prev => !prev), [setIsBandsVisible])
  const bandsPalette = useBandsChartPalette()
  const [candlePriceRange, setCandlePriceRange] = useState<{ min: number; max: number } | undefined>()

  const handleVisiblePriceRangeChange = useCallback((min: number, max: number) => {
    setCandlePriceRange(previous =>
      previous && !hasVisiblePriceRangeChanged(previous, { min, max }) ? previous : { min, max },
    )
  }, [])

  const showBands = isBandsVisible
  const hasUserBands = !!bands.data?.some(isUserBand)
  const collateralSymbol = collateralToken?.symbol
  const borrowSymbol = borrowToken?.symbol
  const chartFooterLegendSets = useMemo(
    () =>
      showBands && hasUserBands
        ? notFalsy<LegendItem>(
            ...chart.legendSets,
            collateralSymbol && { label: collateralSymbol, box: { fill: bandsPalette.userCollateralShareColor } },
            borrowSymbol && { label: borrowSymbol, box: { fill: bandsPalette.userBorrowedShareColor } },
          )
        : chart.legendSets,
    [
      showBands,
      hasUserBands,
      chart.legendSets,
      collateralSymbol,
      borrowSymbol,
      bandsPalette.userCollateralShareColor,
      bandsPalette.userBorrowedShareColor,
    ],
  )

  return (
    <Card size="small" data-testid="market-price-chart">
      <CardHeader
        title={
          // The skeleton is put inside the card header's title typography which gives it color. Sorry for the hack!
          <WithSkeleton loading={isMarketLoading} sx={{ ...(isMarketLoading && { color: 'transparent' }) }}>
            {tokenPair || t`Card Title`}
          </WithSkeleton>
        }
        action={
          <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xs }}>
            <ChartSelect
              options={TIME_OPTIONS}
              activeOption={chart.ohlcChartProps.timeOption}
              setActiveOption={chart.setTimeOption}
              isLoading={chart.isLoading}
            />
            <ToggleBandsChartButton
              label={t`Bands`}
              tooltip={t`The price ranges your position can move through during soft liquidation.`}
              isVisible={isBandsVisible}
              toggle={toggleBandsVisible}
            />
          </Stack>
        }
        slotProps={{ title: { style: { textTransform: 'none' } } }}
      />
      <CardContent component={Stack} sx={{ gap: Spacing.md }}>
        <MarketPriceMetrics />
        <Stack
          sx={{
            display: showBands ? 'grid' : undefined,
            gridTemplateColumns: showBands ? { mobile: '5fr 1fr', tablet: '7fr 1fr' } : undefined,
          }}
        >
          <OhlcChart
            {...chart.ohlcChartProps}
            onVisiblePriceRangeChange={showBands ? handleVisiblePriceRangeChange : undefined}
          />
          {showBands && (
            <BandsChart
              bands={bands}
              oraclePrice={chart.ohlcChartProps.latestOraclePrice}
              collateralToken={collateralToken}
              borrowToken={borrowToken}
              newLiquidationRange={chart.ohlcChartProps.liquidationRange?.new}
              liqRangeCurrentVisible={chart.ohlcChartProps.liqRangeCurrentVisible}
              liqRangeNewVisible={chart.ohlcChartProps.liqRangeNewVisible}
              priceRange={candlePriceRange}
              height={chart.ohlcChartProps.chartHeight}
            />
          )}
        </Stack>
        <ChartFooter
          legendSets={chartFooterLegendSets}
          description={useNewLlamalendHealth() ? SOFT_LIQUIDATION_DESCRIPTION : LEGACY_SOFT_LIQUIDATION_DESCRIPTION}
        />
      </CardContent>
    </Card>
  )
}

export const LegacyChartAndActivityLayout = ({ chart, bands, activity }: ChartAndActivityLayoutProps) => (
  <Stack data-testid="market-chart-and-activity">
    <Tabs
      menu={LEGACY_CHART_AND_ACTIVITY_MENU}
      params={useMemo(() => ({ chart, bands, activity }), [chart, bands, activity])}
      variant="contained"
      ContentWrapper={ActivityTabsContent}
    />
  </Stack>
)

const LegacyMarketPriceChartLayout = ({ chart, bands }: Pick<ChartAndActivityLayoutProps, 'chart' | 'bands'>) => {
  const { tokenPair, isMarketLoading } = useMarketTokenPair()
  const {
    tokens: { collateralToken, borrowToken },
  } = useMarketContext()
  const [isBandsVisible, setIsBandsVisible] = useBandsChartVisible()
  const toggleBandsVisible = useCallback(() => setIsBandsVisible(prev => !prev), [setIsBandsVisible])
  const bandsPalette = useBandsChartPalette()
  const [candlePriceRange, setCandlePriceRange] = useState<{ min: number; max: number } | undefined>()

  const handleVisiblePriceRangeChange = useCallback((min: number, max: number) => {
    setCandlePriceRange(previous =>
      previous && !hasVisiblePriceRangeChanged(previous, { min, max }) ? previous : { min, max },
    )
  }, [])

  const showBands = isBandsVisible
  const hasUserBands = !!bands.data?.some(isUserBand)
  const collateralSymbol = collateralToken?.symbol
  const borrowSymbol = borrowToken?.symbol
  const chartFooterLegendSets = useMemo(
    () =>
      showBands && hasUserBands
        ? notFalsy<LegendItem>(
            ...chart.legendSets,
            collateralSymbol && { label: collateralSymbol, box: { fill: bandsPalette.userCollateralShareColor } },
            borrowSymbol && { label: borrowSymbol, box: { fill: bandsPalette.userBorrowedShareColor } },
          )
        : chart.legendSets,
    [
      showBands,
      hasUserBands,
      chart.legendSets,
      collateralSymbol,
      borrowSymbol,
      bandsPalette.userCollateralShareColor,
      bandsPalette.userBorrowedShareColor,
    ],
  )

  return (
    <Stack
      data-testid="market-price-chart"
      sx={{ gap: Spacing.sm, padding: Spacing.sm, backgroundColor: t => t.design.Layer[1].Fill }}
    >
      <ChartHeader
        chartOptionVariant="select"
        chartSelections={{
          selections: chart.ohlcChartProps.selectChartList.map(selection => ({
            ...selection,
            activeTitle: tokenPair ?? '',
          })),
          activeSelection: chart.selectedChartKey,
        }}
        timeOption={{
          options: TIME_OPTIONS,
          activeOption: chart.ohlcChartProps.timeOption,
          setActiveOption: chart.setTimeOption,
        }}
        isLoading={chart.isLoading || isMarketLoading}
        customButton={
          <ToggleBandsChartButton
            label={t`Bands`}
            tooltip={t`The price ranges your position can move through during soft liquidation.`}
            isVisible={isBandsVisible}
            toggle={toggleBandsVisible}
          />
        }
      />
      <Stack
        sx={{
          display: showBands ? 'grid' : undefined,
          gridTemplateColumns: showBands ? { mobile: '5fr 1fr', tablet: '7fr 1fr' } : undefined,
        }}
      >
        <OhlcChart
          {...chart.ohlcChartProps}
          onVisiblePriceRangeChange={showBands ? handleVisiblePriceRangeChange : undefined}
        />
        {showBands && (
          <BandsChart
            bands={bands}
            oraclePrice={chart.ohlcChartProps.latestOraclePrice}
            collateralToken={collateralToken}
            borrowToken={borrowToken}
            newLiquidationRange={chart.ohlcChartProps.liquidationRange?.new}
            liqRangeCurrentVisible={chart.ohlcChartProps.liqRangeCurrentVisible}
            liqRangeNewVisible={chart.ohlcChartProps.liqRangeNewVisible}
            priceRange={candlePriceRange}
            height={chart.ohlcChartProps.chartHeight}
          />
        )}
      </Stack>
      <ChartFooter
        legendSets={chartFooterLegendSets}
        description={useNewLlamalendHealth() ? SOFT_LIQUIDATION_DESCRIPTION : LEGACY_SOFT_LIQUIDATION_DESCRIPTION}
      />
    </Stack>
  )
}
