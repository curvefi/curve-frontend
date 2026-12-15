import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { RouterLink } from '@ui/components/RouterLink'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { ArrowTopRightIcon } from '@ui/icons/ArrowTopRightIcon'
import type { ExternalHeaderLink } from './types'

const { Spacing } = SizesAndSpaces

export const ExternalAppButtonLinks = ({ links }: { links: ExternalHeaderLink[] }) => (
  <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xs }}>
    {links.map(({ label, href }) => (
      <Button
        key={href}
        color="navigation"
        size="small"
        component={RouterLink}
        href={href}
        endIcon={<ArrowTopRightIcon />}
        target="_blank"
      >
        {label}
      </Button>
    ))}
  </Stack>
)
