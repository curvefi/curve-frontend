import Box from '@mui/material/Box'
import MuiCircularProgress from '@mui/material/CircularProgress'
import { clampPercent } from '@primitives/number.utils'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { IconSize } = SizesAndSpaces

const SIZE_MAPPING = { medium: { size: IconSize.md.desktop, thickness: 9 } }

export const CircularProgress = ({ percent, size }: { percent: number; size: keyof typeof SIZE_MAPPING }) => (
  <Box sx={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
    <MuiCircularProgress
      aria-hidden
      variant="determinate"
      value={100}
      {...SIZE_MAPPING[size]}
      sx={{ color: t => t.design.Color.Neutral[300] }}
    />
    <MuiCircularProgress
      variant="determinate"
      value={clampPercent(percent)}
      {...SIZE_MAPPING[size]}
      sx={{ position: 'absolute', left: 0, color: t => t.design.Color.Primary[500] }}
    />
  </Box>
)
