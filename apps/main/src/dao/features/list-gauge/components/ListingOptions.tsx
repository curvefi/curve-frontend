import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { SelectableCard } from '@ui/components/SelectableCard'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'
import { SKIP_BRIBE_AMOUNT, SKIP_BRIBE_DURATION, VOTE_VECRV_AMOUNT } from '../constants'

const { Spacing } = SizesAndSpaces

const OPTIONS = [
  {
    id: 'vote',
    title: t`Create a DAO vote`,
    description: t`Requires ${formatToken(VOTE_VECRV_AMOUNT, 'veCRV', 'amount')}. Listed after a 7-day vote, if it passes.`,
  },
  {
    id: 'skip',
    title: t`Skip the vote`,
    description: (
      <>
        {t`List immediately. Your ${formatToken(SKIP_BRIBE_AMOUNT, 'crvUSD', 'amount')} goes to Votium as vote incentives.`}
        <br />
        {t`${formatToken(SKIP_BRIBE_AMOUNT / SKIP_BRIBE_DURATION, '', 'amount')} a week for ${SKIP_BRIBE_DURATION} weeks.`}
      </>
    ),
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
