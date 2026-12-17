import { useCallback, useMemo, useState } from 'react'
import { BandsChart } from '@/llamalend/features/bands-chart/BandsChart'
import { useBandsChartPalette } from '@/llamalend/features/bands-chart/hooks/useBandsChartPalette'
import { useBandsData } from '@/llamalend/features/bands-chart/hooks/useBandsData'
import { isUserBand } from '@/llamalend/features/bands-chart/hooks/useProcessedBandsData'
import { useMarketContext } from '@/llamalend/features/market-context'
import { useOhlcChartState } from '@/llamalend/hooks/useOhlcChartState'
import { getTokensQuery } from '@/llamalend/llama.utils'
import { useNewLlamalendHealth } from '@evm-ui/hooks/useFeatureFlags'
import type { MarketType } from '@evm-ui/types/market'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Stack from '@mui/material/Stack'
import type { Amount, Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { notFalsy } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import { OhlcChart } from '@ui/features/candle-chart/OhlcChart'
import { TIME_OPTIONS } from '@ui/features/charts/chart.utils'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { type LegendItem } from '@ui/features/charts/LegendSet'
import { ToggleBandsChartButton } from '@ui/features/charts/ToggleBandsChartButton'
import { fallbackQ, mapQuery, q, type Range } from '@ui/features/queries/util'
import { useBandsChartVisible } from '@ui/features/storage/useLocalStorage'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { decimal } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { getTokenPairUnit } from '@ui/lib/tokens'
import { useMarketActivity } from '../features/market-activity/hooks/useMarketActivity'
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
  const { apiMarket, marketQuery } = useMarketContext()
  const tokens = getTokensQuery(marketQuery, apiMarket)
  return mapQuery(tokens, t => getTokenPairUnit([t.collateralToken?.symbol, t.borrowToken?.symbol] as const))
}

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

export const MarketActivityCard = () => (
  <Card size="small" data-testid="market-activity">
    <CardHeader title={t`Market activity`} />
    <ActivityTable
      table={useMarketActivity()}
      emptyState={{ title: t`No market activity found.` }}
      errorState={{ title: t`Could not load market activity.` }}
    />
  </Card>
)

type MarketPriceChartLayoutProps = { marketType: MarketType; previewPrices?: Range<Decimal> }

export const MarketPriceChartLayout = ({ marketType, previewPrices }: MarketPriceChartLayoutProps) => {
  const tokenPair = useMarketTokenPair()
  const {
    chainId,
    blockchainId,
    marketId,
    marketQuery,
    controllerAddress,
    ammAddress,
    tokens: { collateralToken, borrowToken },
  } = useMarketContext()
  const chart = useOhlcChartState({
    marketType,
    chainId,
    blockchainId,
    marketId,
    previewPrices,
    controllerAddress,
    ammAddress,
  })
  const [isBandsVisible, setIsBandsVisible] = useBandsChartVisible()
  const bands = useBandsData({ chainId, market: marketQuery, enabled: isBandsVisible })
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
          <TypographySkeleton
            query={tokenPair}
            placeholder="tokenPair"
            component="span"
            variant="headingXsBold"
            sx={{ textTransform: 'none' }}
          />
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
