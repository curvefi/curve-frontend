import type { LegendItem } from '@ui/features/charts/LegendSet'
import { t } from '@ui/lib/i18n'
import { DAYS, type Period } from './types'

export const OTHER_LABEL = t`Other`

type Row = { time: number; values: Record<string, number> }

/** Start of a period in unix ms, for filtering full-history datasets client-side. */
export const periodStart = (period: Period) => Date.now() - DAYS[period] * 86_400_000

/**
 * Keeps the largest `max - 1` keys by total and folds the rest into "Other".
 * The chart palette has 8 colors, so a stack never gets more series than that.
 */
export const foldSeries = (rows: Row[], max = 8) => {
  const totals: Record<string, number> = {}
  rows.forEach(({ values }) => Object.entries(values).forEach(([k, v]) => (totals[k] = (totals[k] ?? 0) + v)))
  const sorted = Object.keys(totals).toSorted((a, b) => totals[b] - totals[a])
  const keys = sorted.length > max ? [...sorted.slice(0, max - 1), OTHER_LABEL] : sorted
  const kept = new Set(keys)
  return {
    keys,
    rows: rows.map(({ time, values }) => {
      const folded: Record<string, number> = {}
      Object.entries(values).forEach(([k, v]) => {
        const key = kept.has(k) ? k : OTHER_LABEL
        folded[key] = (folded[key] ?? 0) + v
      })
      return { time, values: folded }
    }),
  }
}

/** Box legend entries, one per series, in palette order. */
export const boxLegend = (labels: string[], colors: string[]): LegendItem[] =>
  labels.map((label, i) => ({ label, box: { fill: colors[i] } }))

/** One stacked series per key; `type: 'line'` with `areaStyle` gives a stacked area. */
export const stackedSeries = (keys: string[], rows: Row[], type: 'bar' | 'line') =>
  keys.map(name => ({
    name,
    type,
    stack: 'total',
    data: rows.map(r => r.values[name] ?? 0),
    ...(type === 'line' && { areaStyle: {} }),
  }))

/** ButtonExport data for stacked rows: one column per key. */
export const exportRows = (keys: string[], rows: Row[]) =>
  Object.fromEntries(keys.map(k => [k, rows.map(x => ({ time: x.time, value: x.values[k] ?? 0 }))]))

/** Sums items into a key → value record, for one row of a stacked chart. */
export const toValues = <T>(xs: T[], key: (x: T) => string, value: (x: T) => number) => {
  const values: Record<string, number> = {}
  xs.forEach(x => (values[key(x)] = (values[key(x)] ?? 0) + value(x)))
  return values
}

export const ALL_CHAINS = t`All chains`

/** Keeps only the picked chain's values, or all of them. */
export const pickChain = (chain: string, rows: Row[]): Row[] =>
  chain === ALL_CHAINS ? rows : rows.map(({ time, values }) => ({ time, values: { [chain]: values[chain] ?? 0 } }))
