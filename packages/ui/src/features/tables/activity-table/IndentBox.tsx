import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import { mapBreakpoints } from '@ui/features/themes/basic-theme'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { Spacing, IconSize } = SizesAndSpaces

// Mobile breakpoint has no indent as they don't have breakdown rows (expanded panel is different).
const marginInlineStart = mapBreakpoints(Spacing.xs, (gap, breakpoint) =>
  breakpoint === 'mobile' ? '0' : `calc(${gap} + ${IconSize.md[breakpoint]})`,
)

/** Aligns the Action header and labels with the expanded-row toggle's text. */
export const IndentBox = ({ children }: { children: ReactNode }) => <Box sx={{ marginInlineStart }}>{children}</Box>
