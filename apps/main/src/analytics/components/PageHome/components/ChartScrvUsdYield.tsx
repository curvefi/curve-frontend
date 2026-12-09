import { useMemo, useState } from 'react'
import { ButtonExport } from '@/analytics/features/charts/components/ButtonExport'
import { ButtonFullscreen } from '@/analytics/features/charts/components/ButtonFullscreen'
import { EChartsCard } from '@/analytics/features/charts/components/EChartsCard'
import { createChartOptions, createPalette, createTooltip, timeToCategory } from '@/analytics/features/charts/options'
import { llama } from '@/analytics/llamadash'
import { useScrvUsdYield } from '@/loan/entities/scrvusd-yield.query'
import { useTheme } from '@mui/material/styles'
import { formatNumber } from '@primitives/number.utils'
import { ChartFooter } from '@ui/features/charts/ChartFooter'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import type { LegendItem } from '@ui/features/charts/LegendSet'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { timeOptions, type TimeOption } from '@ui/lib/validation/time-option-validation'

const APY_LABEL = t`Projected APY`
const AVG_LABEL = t`7-day average`

/** scrvUSD projected yield over time */
export function ChartScrvUsdYield() {
  const [timeOption, setTimeOption] = useState<TimeOption>('6M')
  const [fullscreen, , closeFullscreen, toggleFullscreen] = useSwitch(false)
  const { data, isFetching: loading, dataUpdatedAt } = useScrvUsdYield({ timeOption })

  const theme = useTheme()
  const palette = createPalette({ theme })

  const legendSets: LegendItem[] = useMemo(
    () => [
      { label: APY_LABEL, line: { lineStroke: palette.colors[0] } },
      { label: AVG_LABEL, line: { lineStroke: palette.colors[1] } },
    ],
    [palette.colors],
  )

  const chartData = useMemo(
    () =>
      llama(data ?? [])
        .map(x => ({ time: x.timestamp, apy: x.apyProjected, avg: x.proj_apy_7d_avg }))
        .orderBy(x => x.time, 'asc')
        .value(),
    [data],
  )

  const option = useMemo(
    () =>
      createChartOptions({
        legendSets,
        options: {
          tooltip: createTooltip(value => formatNumber(value, 'percent.value')),
          xAxis: { data: chartData.map(x => timeToCategory(x.time)) },
          yAxis: { axisLabel: { formatter: (v: number) => formatNumber(v, 'percent.value') } },
          series: [
            { name: APY_LABEL, data: chartData.map(x => x.apy), type: 'line' },
            { name: AVG_LABEL, data: chartData.map(x => x.avg), type: 'line' },
          ],
        },
        palette,
      }),
    [legendSets, chartData, palette],
  )

  return (
    <EChartsCard
      source="Curve API"
      updatedAt={dataUpdatedAt}
      title={t`scrvUSD yield`}
      loading={loading}
      option={option}
      fullscreen={fullscreen}
      onCloseFullscreen={closeFullscreen}
      action={
        <>
          <ChartSelect
            options={timeOptions}
            activeOption={timeOption}
            setActiveOption={setTimeOption}
            isLoading={loading}
          />
          <ButtonExport
            filename="scrvusd_yield"
            data={{ apy: chartData.map(x => ({ time: x.time, value: x.apy })) }}
            fullscreen={fullscreen}
          />
          <ButtonFullscreen onToggle={toggleFullscreen} fullscreen={fullscreen} />
        </>
      }
    >
      <ChartFooter
        legendSets={legendSets}
        description={t`The yield scrvUSD holders earn, projected from the current rate. It follows how much interest crvUSD borrowers pay and the share the DAO sends to savers.`}
      />
    </EChartsCard>
  )
}
