import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { Spacing } = SizesAndSpaces

export type ChartValue = { label: string; value: string }

/** Rows of values in the chart's top left corner. They let the crosshair through. */
export const ChartValues = ({ rows }: { rows: ChartValue[][] }) => (
  <Stack
    data-testid="chart-values"
    sx={{ position: 'absolute', top: 0, left: 0, zIndex: 3, pointerEvents: 'none', fontVariantNumeric: 'tabular-nums' }}
  >
    {rows.map(values => (
      <Stack key={values[0].label} direction="row" sx={{ columnGap: Spacing.sm, flexWrap: 'wrap' }}>
        {values.map(({ label, value }) => (
          <Typography key={label} variant="bodyXsRegular" color="textTertiary">
            {label}{' '}
            <Typography component="span" variant="bodyXsBold" color="textPrimary">
              {value}
            </Typography>
          </Typography>
        ))}
      </Stack>
    ))}
  </Stack>
)
