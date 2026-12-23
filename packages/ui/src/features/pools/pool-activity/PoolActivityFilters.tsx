import Stack from '@mui/material/Stack'
import { SelectableChip } from '@ui/components/SelectableChip'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useIsMobile } from '@ui/hooks/useBreakpoints'
import type { usePoolActivity } from './hooks/usePoolActivity'

const { Spacing } = SizesAndSpaces

type Filters = ReturnType<typeof usePoolActivity>['filters']
type Chip = Filters['chips'][number]

const KindChip = ({ id, label, icon: Icon, ...props }: Chip) => (
  <SelectableChip
    {...props}
    label={!useIsMobile() && label}
    icon={<Icon />}
    size="medium"
    variant="ghost"
    data-testid={`chip-${id}`}
  />
)

export const PoolActivityFilters = ({ chips }: Filters) => (
  <Stack
    direction="row"
    sx={{ justifyContent: 'end', gap: Spacing.xs, padding: Spacing.sm, backgroundColor: t => t.design.Layer[1].Fill }}
  >
    {chips.map(chip => (
      <KindChip key={chip.id} {...chip} />
    ))}
  </Stack>
)
