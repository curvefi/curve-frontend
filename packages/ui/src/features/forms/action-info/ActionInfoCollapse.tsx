import type { ReactNode } from 'react'
import Collapse, { CollapseProps } from '@mui/material/Collapse'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import { ACTION_INFO_GROUP_SX } from '@ui/features/forms/action-info/action-info.constants'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { Spacing } = SizesAndSpaces

export const ActionInfoCollapse = ({
  children,
  isOpen = true,
  testId,
}: {
  children: ReactNode
  isOpen: CollapseProps['in']
  testId?: string
}) => (
  <Collapse in={isOpen} data-testid={testId}>
    <Stack divider={<Divider sx={{ marginInline: Spacing.md }} />} sx={{ gap: ACTION_INFO_GROUP_SX.gap }}>
      {children}
    </Stack>
  </Collapse>
)
