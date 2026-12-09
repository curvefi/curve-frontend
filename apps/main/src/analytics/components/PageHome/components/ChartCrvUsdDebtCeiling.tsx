import { useMemo } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { BAR_X_AXIS, createChartOptions, createPalette, createTooltip } from '@/analytics/features/charts/options'
import { boxLegend } from '@/analytics/features/charts/series'
import { llama } from '@/analytics/llamadash'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useCrvUsdMarkets } from '../queries/useCrvUsdMarkets.query'

const DEBT_LABEL = t`Debt`
const CEILING_LABEL = t`Debt ceiling`
const MAX_MARKETS = 12

/** crvUSD mint markets: current debt next to the debt ceiling */
export function ChartCrvUsdDebtCeiling() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useCrvUsdMarkets({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const markets = useMemo(
    () =>
      llama(data ?? [])
        .filter(x => x.debtCeiling > 0)
        .orderBy(x => x.borrowed, 'desc')
        .take(MAX_MARKETS)
        .value(),
    [data],
  )

  const legendSets = useMemo(() => boxLegend([DEBT_LABEL, CEILING_LABEL], palette.colors), [palette.colors])

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'usd.notional')),
          xAxis: { ...BAR_X_AXIS, data: markets.map(x => x.name) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'usd.notional') } },
          series: [
            { name: DEBT_LABEL, type: 'bar', data: markets.map(x => x.borrowed) },
            { name: CEILING_LABEL, type: 'bar', data: markets.map(x => x.debtCeiling) },
          ],
        },
        palette,
      }),
    [legendSets, markets, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`Mint markets: debt vs ceiling`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`crvUSD minted`}
            value={data?.reduce((a, x) => a + x.borrowed, 0)}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Debt ceiling`}
            value={data?.reduce((a, x) => a + x.debtCeiling, 0)}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Ceiling used`}
            value={
              data && (100 * data.reduce((a, x) => a + x.borrowed, 0)) / data.reduce((a, x) => a + x.debtCeiling, 0)
            }
            valueOptions={{ unit: 'percentage' }}
          />
        </MetricsGrid>
      }
      action={<ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />}
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`crvUSD minted in each Ethereum mint market next to the most the DAO allows it to mint. A market close to its ceiling has little room left to borrow.`}
      />
    </EChartsCard>
  )
}
