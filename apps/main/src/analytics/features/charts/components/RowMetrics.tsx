import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { t } from '@ui/lib/i18n'

type Row = { values: Record<string, number> }

const rowTotal = ({ values }: Row) => Object.values(values).reduce((a, b) => a + b, 0)

/**
 * Key numbers for the rows on screen, so they follow the period and chain pickers.
 * `level` series (TVL) show the latest value and change; `flow` series (volume, fees) show the total and average.
 */
export function RowMetrics({
  rows,
  kind,
  averageLabel,
  latestLabel,
}: {
  rows: Row[]
  kind: 'level' | 'flow'
  averageLabel?: string
  /** Adds the last row's total to a `flow` series */
  latestLabel?: string
}) {
  const totals = rows.map(rowTotal)
  const sum = totals.reduce((a, b) => a + b, 0)
  const [first, last] = [totals[0], totals.at(-1)]
  return (
    <MetricsGrid>
      {kind === 'level' ? (
        <>
          <Metric category="analytics.chartStats" label={t`Current`} value={last} valueOptions={{ unit: 'dollar' }} />
          <Metric
            category="analytics.chartStats"
            label={t`Change in period`}
            value={first && last != null ? (100 * (last - first)) / first : undefined}
            valueOptions={{ unit: 'percentage' }}
          />
        </>
      ) : (
        <>
          {latestLabel && (
            <Metric
              category="analytics.chartStats"
              label={latestLabel}
              value={last}
              valueOptions={{ unit: 'dollar' }}
            />
          )}
          <Metric
            category="analytics.chartStats"
            label={t`Total in period`}
            value={sum}
            valueOptions={{ unit: 'dollar' }}
          />
          <Metric
            category="analytics.chartStats"
            label={averageLabel ?? t`Average`}
            value={totals.length ? sum / totals.length : undefined}
            valueOptions={{ unit: 'dollar' }}
          />
        </>
      )}
    </MetricsGrid>
  )
}
