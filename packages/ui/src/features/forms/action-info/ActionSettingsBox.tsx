import type { ReactNode } from 'react'
import Stack from '@mui/material/Stack'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { borderStyle } from '@ui/lib/mui'

const { Spacing } = SizesAndSpaces

/** The bordered box that groups a form's route and execution settings (route, slippage, price impact). */
export const ActionSettingsBox = ({ children, testId }: { children: ReactNode; testId?: string }) => (
  <Stack
    data-testid={testId}
    sx={{ backgroundColor: t => t.design.Layer[2].Fill, border: borderStyle, padding: Spacing.xs }}
  >
    {children}
  </Stack>
)
