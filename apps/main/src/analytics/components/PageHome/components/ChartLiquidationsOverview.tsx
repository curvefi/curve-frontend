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
import { useBadDebt } from '../queries/useBadDebt.query'

const DEBT_LABEL = t`crvUSD`
const CEILING_LABEL = t`LlamaLend`

/** Debt that can be liquidated right now, per chain, crvUSD vs LlamaLend */
export function ChartLiquidationsOverview() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useBadDebt({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const markets = useMemo(() => {
    const debt = (kind: 'crvusd' | 'lending') =>
      (data ?? [])
        .filter(x => x.kind === kind)
        .reduce((m, x) => m.set(x.chain, (m.get(x.chain) ?? 0) + x.liquidatablePosDebtUsd), new Map<string, number>())
    const crvusd = debt('crvusd')
    const lending = debt('lending')
    return llama([...new Set([...crvusd.keys(), ...lending.keys()])])
      .map(chain => ({ name: chain, borrowed: crvusd.get(chain) ?? 0, debtCeiling: lending.get(chain) ?? 0 }))
      .filter(x => x.borrowed + x.debtCeiling > 0)
      .orderBy(x => x.borrowed + x.debtCeiling, 'desc')
      .value()
  }, [data])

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
      title={t`Liquidations overview`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      metrics={
        <MetricsGrid>
          <Metric
            category="analytics.chartStats"
            label={t`Debt that can be liquidated`}
            value={data?.reduce((a, x) => a + x.liquidatablePosDebtUsd, 0)}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Positions that can be liquidated`}
            value={data?.reduce((a, x) => a + x.liquidatablePositions, 0)}
            valueOptions={{}}
          />
          <Metric
            category="analytics.chartStats"
            label={t`Borrowers in soft liquidation`}
            value={data?.reduce((a, x) => a + x.softLiquidationUsers, 0)}
            valueOptions={{}}
          />
        </MetricsGrid>
      }
      action={<ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />}
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Debt in positions that can be liquidated right now, per chain. A spike means many borrowers are close to losing collateral after a price move.`}
      />
    </EChartsCard>
  )
}
