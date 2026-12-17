import { sortBy } from 'lodash'
import { useMemo, useState } from 'react'
import { BORROW_RATE_TITLE, SUPPLY_RATE_TITLE } from '@/llamalend/constants'
import { getUtilizationPercent } from '@/llamalend/llama.utils'
import { RateCurveTooltip } from '@/llamalend/tooltips/chart/RateCurveTooltip'
import { TooltipOptions } from '@/llamalend/tooltips/tooltip.utils'
import { UtilizationTooltip } from '@/llamalend/tooltips/UtilizationTooltip'
import { TotalDebtMetric, TotalLiquidityMetric } from '@/llamalend/widgets/MarketMetrics'
import { useAvailableLiquidity } from '@/llamalend/widgets/page-header/hooks/usePageHeader'
import { EvmChartStateWrapper } from '@evm-ui/shared/ui/EvmChartStateWrapper'
import { MarketType } from '@evm-ui/types/market'
import { CardContent, Stack } from '@mui/material'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { notFalsy } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { CHART_LINE_DASH_PATTERNS, type ChartLineDashPattern } from '@ui/features/charts/chart.utils'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { EChartsLineChart, type LineSeriesConfig } from '@ui/features/charts/EChartsLineChart'
import type { LegendItem } from '@ui/features/charts/LegendSet'
import { combineQueries } from '@ui/features/queries/combine'
import { fallbackQ, mapQuery, q, useMappedQuery } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { decimal } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { useMarketContext } from '../features/market-context'
import { useMarketCapAndAvailable } from '../queries/market/market-cap-and-available.query'
import { useRateCurve } from '../queries/market/market-rate-curve.query'
import { useMarketTotalDebt } from '../queries/market/market-total-debt.query'

const { Spacing, Height } = SizesAndSpaces

const METRIC_CATEGORY = 'llamalend.marketCharts'

export type RateCurveChartPoint = { utilization: number; borrowApr: number; supplyApy: number }

type RateCurveSeriesKey = keyof Omit<RateCurveChartPoint, 'utilization'>

const SERIES_CONFIG: { key: RateCurveSeriesKey; label: string; dash?: ChartLineDashPattern }[] = [
  { key: 'borrowApr', label: BORROW_RATE_TITLE },
  { key: 'supplyApy', label: SUPPLY_RATE_TITLE, dash: CHART_LINE_DASH_PATTERNS.wide },
]

const transform = ({ rates = [] }: { rates: RateCurveChartPoint[] | undefined }): RateCurveChartPoint[] =>
  sortBy(rates, 'utilization')

export const MarketRateCurveChart = () => {
  const {
    chainId,
    blockchainId,
    marketId,
    marketQuery,
    controllerAddress,
    apiMarket,
    tokens: { borrowToken },
  } = useMarketContext()
  const [visibleSeries, setVisibleSeries] = useState<RateCurveSeriesKey[]>(SERIES_CONFIG.map(({ key }) => key))
  const {
    design: { Color },
  } = useTheme()
  // the rate curve query stays idle until the market provides the controller address
  const rateCurve = combineQueries(
    [q(useRateCurve({ blockchainId, contractAddress: controllerAddress })), fallbackQ(marketQuery, apiMarket)],
    rateCurve => rateCurve,
  )
  const capAndAvailable = useMarketCapAndAvailable({ chainId, marketId })
  const totalDebt = fallbackQ(
    q(useMarketTotalDebt({ chainId, marketId })),
    mapQuery(apiMarket, m => decimal(m?.assets.borrowed.balance)),
  )
  const availableLiquidity = useAvailableLiquidity({ chainId, marketQuery, apiMarket })

  const currentUtilization = fallbackQ(
    mapQuery(capAndAvailable, ({ available, totalAssets }) => getUtilizationPercent(available, totalAssets)),
    mapQuery(rateCurve, ({ currentUtilization }) => currentUtilization),
  )
  const utilizationBreakdown = combineQueries(
    [totalDebt, capAndAvailable],
    (debt, { totalAssets }) =>
      `${formatNumber(debt, { abbreviate: true })}/${formatNumber(totalAssets, {
        abbreviate: true,
      })} ${borrowToken?.symbol ?? ''}`,
  )

  const chartData = useMappedQuery(rateCurve, transform)

  const markLines = useMemo(
    () =>
      notFalsy(
        currentUtilization.data != null && {
          value: currentUtilization.data,
          label: formatNumber(currentUtilization.data, 'percent.rate'),
          color: Color.Primary[500],
          dash: CHART_LINE_DASH_PATTERNS.tight,
        },
      ),
    [currentUtilization.data, Color.Primary],
  )

  const seriesColors: Record<RateCurveSeriesKey, string> = useMemo(
    () => ({ borrowApr: Color.Primary[500], supplyApy: Color.Tertiary[400] }),
    [Color.Primary, Color.Tertiary],
  )

  const series: LineSeriesConfig<RateCurveSeriesKey>[] = useMemo(
    () => SERIES_CONFIG.map(serie => ({ ...serie, color: seriesColors[serie.key] })),
    [seriesColors],
  )

  const legendSets: LegendItem[] = useMemo(
    () =>
      SERIES_CONFIG.map(({ key, label, dash }) => ({
        label,
        line: { lineStroke: seriesColors[key], dash },
        toggled: visibleSeries.includes(key),
        onToggle: () =>
          setVisibleSeries(prev => (prev.includes(key) ? prev.filter(item => item !== key) : [...prev, key])),
      })),
    [seriesColors, visibleSeries],
  )

  return (
    <Card size="small" data-testid="interest-rate-utilization-chart">
      <CardHeader title={t`Interest Rate & Utilization`} />
      <CardContent component={Stack} sx={{ gap: Spacing.md }}>
        <MetricsGrid>
          <Metric
            category={METRIC_CATEGORY}
            label={t`Utilization`}
            value={fallbackQ(
              currentUtilization,
              mapQuery(apiMarket, m => m?.utilizationPercent),
            )}
            valueOptions={{ unit: 'percentage' }}
            notional={utilizationBreakdown}
            valueTooltip={{
              title: t`Utilization`,
              body: <UtilizationTooltip marketType={MarketType.Lend} />,
              ...TooltipOptions,
            }}
          />
          <TotalDebtMetric
            category={METRIC_CATEGORY}
            value={totalDebt}
            symbol={borrowToken?.symbol}
            usdRate={availableLiquidity.usdRate}
          />
          <TotalLiquidityMetric
            category={METRIC_CATEGORY}
            value={availableLiquidity.total}
            symbol={borrowToken?.symbol}
            usdRate={availableLiquidity.usdRate}
          />
        </MetricsGrid>
        <EvmChartStateWrapper
          query={chartData}
          height={Height.chart.sm}
          errorState={{ description: t`Unable to fetch rate curve data.` }}
        >
          {data => (
            <EChartsLineChart<RateCurveChartPoint, RateCurveSeriesKey, 'utilization'>
              data={data}
              height={Height.chart.sm}
              xKey="utilization"
              series={series}
              visibleSeries={visibleSeries}
              xAxisType="value"
              markLines={markLines}
              xTickFormatter={value => formatNumber(+value, 'percent.rate')}
              yTickFormatter={value => formatNumber(+value, 'percent.rate')}
              yPaddingRatio={0.05}
              renderTooltip={props => <RateCurveTooltip {...props} />}
            />
          )}
        </EvmChartStateWrapper>
        <ChartFooter
          legendSets={legendSets}
          description={t`This chart illustrates the relationship between utilization and interest rates in this market. It reflects the market’s monetary policy—how rates adjust based on supply and demand dynamics.`}
        />
      </CardContent>
    </Card>
  )
}
