import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts-for-react/lib/types'
import { createContext, type ReactNode, use } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatDate } from '@primitives/date.utils'
import { WithWrapper } from '@ui/components/WithWrapper'
import { DialogFullscreen } from '@ui/features/charts/DialogFullscreen'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { Spacing, Height } = SizesAndSpaces

export const MIN_HEIGHT = Height.chart.md // (default) min height of charts when not in fullscreen

/** Chart height set by the page layout (hero, secondary), so chart components don't each take a size prop. */
export const ChartSizeContext = createContext<keyof typeof Height.chart>('md')

type ChartCardProps = {
  /** Card title */
  title: ReactNode
  /** Card actions */
  action?: ReactNode
  /** Whether the chart is currently loading or not */
  loading: boolean
  /** EChart options */
  option: EChartsOption
  /** Content for above the chart, usually metrics */
  metrics?: ReactNode
  /** Whether the card should be shown as a fullscreen modal or not */
  fullscreen?: boolean
  /** When the fullscreen modal is being closed */
  onCloseFullscreen?: () => void
  /** Content for below the chart, like an optional legend for example */
  children?: ReactNode
  testId?: string
  /** Where the data comes from, shown under the chart */
  source?: string
  /** When the data was last fetched, in unix ms */
  updatedAt?: number
}

/** General purpose card for ECharts graphs with optional support of fullscreen mode */
export const EChartsCard = ({
  title,
  action,
  loading,
  option,
  metrics,
  fullscreen = false,
  onCloseFullscreen,
  children,
  testId,
  source,
  updatedAt,
}: ChartCardProps) => {
  const height = Height.chart[use(ChartSizeContext)]
  return (
    <WithWrapper shouldWrap={fullscreen} Wrapper={DialogFullscreen} onClose={() => onCloseFullscreen?.()}>
      {/** A lot of flex and height code is to make sure the chart expands correctly in fullscreen mode */}
      <Card component={Stack} sx={{ height: '100%' }} {...(!fullscreen && { size: 'small' })} data-testid={testId}>
        <CardHeader
          title={title}
          action={
            <Stack direction="row" sx={{ gap: Spacing.xs }}>
              {action}
            </Stack>
          }
          {...(fullscreen && { sx: { marginInlineStart: Spacing.md }, variant: 'inline' })}
        />

        <CardContent component={Stack} sx={{ gap: Spacing.md, flexGrow: 1 }}>
          {metrics}
          <Box sx={{ position: 'relative', ...(fullscreen && { flexGrow: 1 }) }}>
            {loading && <CircularProgress sx={{ position: 'absolute', inset: 0, margin: 'auto', zIndex: 2 }} />}
            <ReactECharts
              notMerge
              // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Existing violation before enabling this rule.
              option={option}
              style={{ height: '100%', ...(!fullscreen && { minHeight: height }), ...(loading && { opacity: 0.5 }) }}
            />
          </Box>

          {children}
          {source && (
            <Typography variant="bodyXsRegular" color="textTertiary">
              {t`Source: ${source}`}
              {!!updatedAt && ` · ${t`Updated ${formatDate(updatedAt, 'long')}`}`}
            </Typography>
          )}
        </CardContent>
      </Card>
    </WithWrapper>
  )
}
