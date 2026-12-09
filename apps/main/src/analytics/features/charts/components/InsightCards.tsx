import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import type { Nullish } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { RouterLink } from '@ui/components/RouterLink'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { Spacing } = SizesAndSpaces

/** The sentence each Insights page opens with: what Curve does for this page's reader, in live numbers. */
export const Headline = ({ children }: { children: ReactNode }) => (
  <Typography variant="headingXxl" component="h1" sx={{ maxWidth: '24ch' }}>
    {children}
  </Typography>
)

/** A USD amount inside the headline, in the accent color so the live figures stand out from the sentence. */
export const Live = ({ value }: { value: number | Nullish }) => (
  <Box component="span" sx={{ color: 'primary.main' }}>
    {formatNumber(value, 'usd.notional')}
  </Box>
)

/** Points of a line through `values`, scaled into a 100×32 box; decorative, so no axes. */
const sparkPoints = (values: number[]) => {
  const min = Math.min(...values)
  const range = Math.max(...values) - min || 1
  return values
    .map((v, i) => `${(100 * i) / Math.max(values.length - 1, 1)},${30 - (28 * (v - min)) / range}`)
    .join(' ')
}

const Sparkline = ({ values }: { values: number[] }) => {
  const theme = useTheme()
  return (
    <Box
      component="svg"
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      aria-hidden="true"
      sx={{ width: '100%', height: 48 }}
    >
      {values.length > 1 && (
        <polyline
          points={sparkPoints(values)}
          fill="none"
          stroke={theme.palette.primary.main}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </Box>
  )
}

/** One reader's card: two numbers, the trend of the first one, and where to go next. The whole card is the link. */
export const InsightCard = ({
  name,
  icon,
  trend,
  trendLabel,
  action,
  href,
  children,
}: {
  name: string
  icon: ReactNode
  /** History of the card's first number, oldest first */
  trend: number[]
  /** What the trend shows and over how long, e.g. "TVL, 30 days" */
  trendLabel: string
  action: string
  href: string
  /** Two InsightMetrics */
  children: ReactNode
}) => (
  <Card size="small" sx={{ height: '100%' }}>
    <CardActionArea component={RouterLink} href={href} sx={{ height: '100%' }}>
      {/* The trend and link sit at the bottom, so they line up across cards whose metrics differ in height */}
      <CardContent component={Stack} sx={{ gap: Spacing.md, height: '100%', boxSizing: 'border-box' }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.sm }}>
          {icon}
          <Typography variant="headingXsBold" color="primary">
            {name}
          </Typography>
        </Stack>
        <MetricsGrid variant="fill">{children}</MetricsGrid>
        <Stack sx={{ gap: Spacing.sm, marginBlockStart: 'auto' }}>
          <Sparkline values={trend} />
          <Stack direction="row" sx={{ justifyContent: 'space-between', gap: Spacing.sm }}>
            <Typography variant="bodySBold" color="primary">
              {action}
            </Typography>
            <Typography variant="bodyXsRegular" color="textTertiary">
              {trendLabel}
            </Typography>
          </Stack>
        </Stack>
      </CardContent>
    </CardActionArea>
  </Card>
)

export const InsightMetric = ({
  value,
  unit = 'dollar',
  ...props
}: Pick<Parameters<typeof Metric>[0], 'label' | 'labelTooltip'> & {
  value: number | Nullish
  unit?: NonNullable<Parameters<typeof Metric>[0]['valueOptions']>['unit']
}) => <Metric category="analytics.chartStats" value={value ?? undefined} valueOptions={{ unit }} {...props} />

export const InsightCards = ({ children }: { children: ReactNode }) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: { mobile: '1fr', desktop: 'repeat(3, minmax(0, 1fr))' },
      gap: Spacing.md,
    }}
  >
    {children}
  </Box>
)
