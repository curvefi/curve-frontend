import IconButton from '@mui/material/IconButton'
import { DownloadIcon } from '@ui/icons/DownloadIcon'
import { t } from '@ui/lib/i18n'

/** Prefixes a cell that a spreadsheet could read as a formula. */
const escapeCell = (cell: string) => (/^\s*[=+\-@\t\r\n＝＋－＠]/.test(cell) ? `'${cell}` : cell)
const quote = (cell: unknown) =>
  `"${escapeCell(cell == null ? '' : `${cell as string | number}`).replaceAll('"', '""')}"`
const cellValue = (x: unknown): unknown =>
  Array.isArray(x) ? (x as unknown[]).at(-1) : x && typeof x === 'object' && 'value' in x ? x.value : x

/** CSV of what the chart draws: one row per x-axis category, one column per series. */
type ChartView = { xAxis?: unknown; series?: unknown }

const createViewCsv = (option: ChartView) => {
  const xAxis = [option.xAxis].flat()[0] as { data?: unknown[] } | undefined
  const series = [option.series].flat().filter(Boolean) as { name?: string; data?: unknown[] }[]
  const categories = xAxis?.data ?? series[0]?.data?.map((_, i) => i) ?? []
  return [
    ['', ...series.map(s => s.name)].map(quote).join(';'),
    ...categories.map((category, i) => [category, ...series.map(s => cellValue(s.data?.[i]))].map(quote).join(';')),
  ].join('\n')
}

/** Downloads the chart's current view (period, chain, view toggle) as CSV. */
export const ButtonExportView = ({
  filename,
  option,
  fullscreen,
}: {
  filename: string
  option: ChartView
  fullscreen: boolean
}) => (
  <IconButton
    aria-label={t`Download CSV`}
    onClick={() => {
      const url = URL.createObjectURL(new Blob([createViewCsv(option)], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `${filename}.csv`
      link.click()
      URL.revokeObjectURL(url)
    }}
    size={fullscreen ? 'small' : 'extraSmall'}
  >
    <DownloadIcon />
  </IconButton>
)
