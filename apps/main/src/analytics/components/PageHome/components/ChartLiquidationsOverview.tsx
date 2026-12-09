import { useMemo } from 'react'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { BAR_X_AXIS, createChartOptions, createPalette, createTooltip } from '@/analytics/features/charts/options'
import { boxLegend } from '@/analytics/features/charts/series'
import { llama } from '@/analytics/llamadash'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { useLiquidationsOverview } from '../queries/useLiquidationsOverview.query'

const DEBT_LABEL = t`crvUSD`
const CEILING_LABEL = t`LlamaLend`

/** Debt that can be liquidated right now, per chain, crvUSD vs LlamaLend */
export function ChartLiquidationsOverview() {
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useLiquidationsOverview({})

  const theme = useTheme()
  const palette = createPalette({ theme })

  const markets = useMemo(() => {
    const debt = (xs: { chain: string; liquidatablePosDebtUsd: number }[] = []) =>
      new Map(xs.map(x => [x.chain, x.liquidatablePosDebtUsd]))
    const crvusd = debt(data?.crvusd)
    const lending = debt(data?.lending)
    return llama([...new Set([...crvusd.keys(), ...lending.keys()])])
      .map(chain => ({ name: chain, borrowed: crvusd.get(chain) ?? 0, debtCeiling: lending.get(chain) ?? 0 }))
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
      action={<ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />}
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`Debt in positions that can be liquidated right now, per chain. A spike means many borrowers are close to losing collateral after a price move.`}
      />
    </EChartsCard>
  )
}
