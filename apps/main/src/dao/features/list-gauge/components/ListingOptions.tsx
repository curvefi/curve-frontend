import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { SelectableCard } from '@ui/components/SelectableCard'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

const OPTIONS = [
  {
    id: 'vote',
    title: t`Create a DAO vote`,
    description: t`Requires 2,500 veCRV. Listed after a 7-day vote, if it passes.`,
  },
  {
    id: 'skip',
    title: t`Skip the vote`,
    description: t`List immediately. Your 10,000 crvUSD goes to Votium as vote incentives, 2,500 a week for 4 weeks.`,
  },
] as const

export type ListingOption = (typeof OPTIONS)[number]['id']

export const ListingOptions = ({
  value,
  onChange,
  disabled,
}: {
  value: ListingOption
  onChange: (option: ListingOption) => void
  disabled: boolean
}) => (
  <Stack spacing={Spacing.sm}>
    {OPTIONS.map(({ id, title, description }) => (
      <SelectableCard
        key={id}
        isSelected={value === id}
        disabled={disabled}
        onClick={() => onChange(id)}
        sx={{ padding: Spacing.md, justifyContent: 'start' }}
      >
        <Stack spacing={Spacing.xxs}>
          <Typography variant="bodyMBold">{title}</Typography>
          <Typography variant="bodyXsRegular" color="textSecondary">
            {description}
          </Typography>
        </Stack>
      </SelectableCard>
    ))}
  </Stack>
)
