import { constant, truncate } from 'lodash'
import { ProposalVoteStatusBox } from '@/dao/components/ProposalVoteStatusBox'
import { useVotingTimeLeft } from '@/dao/hooks/useVotingTimeLeft'
import type { ProposalData } from '@/dao/utils/proposal'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Badge, type BadgeProps } from '@ui/components/Badge'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

const MAX_METADATA_LENGTH = 300
const MAX_METADATA_SEPARATOR = ' '

const BADGE_LABELS: Record<ProposalData['status'] | ProposalData['type'], string> = {
  ownership: t`Ownership`,
  parameter: t`Parameter`,
  Active: t`Active`,
  Passed: t`Passed`,
  Denied: t`Denied`,
}

const BADGE_STATUS_COLOR: Record<ProposalData['status'], BadgeProps['color']> = {
  Active: 'highlight',
  Passed: 'active',
  Denied: 'alert',
}

const BADGE_EXECUTED: Record<`${boolean}`, { label: string; color: BadgeProps['color'] }> = {
  true: { label: t`Executed`, color: 'active' },
  false: { label: t`Executable`, color: 'accent' },
}

export const Proposal = ({
  proposalData,
  proposalData: { id, type, timestamp, metadata, status, executed },
  handleClick,
}: {
  proposalData: ProposalData
  handleClick: (rProposalId: string) => void
}) => (
  <Card size="small" onClick={() => handleClick(`${id}-${type}`)} sx={{ cursor: 'pointer' }}>
    <CardContent
      sx={{
        backgroundColor: t => t.design.Table.Row.Default,
        '&:hover': { backgroundColor: t => t.design.Table.Row.Hover },
      }}
    >
      <Grid container spacing={Spacing.lg}>
        <Grid size={{ mobile: 12, tablet: 8 }}>
          <Stack sx={{ gap: Spacing.md }}>
            <MetricsGrid>
              <Stack direction="row" sx={{ gap: Spacing.sm, flexWrap: 'wrap' }}>
                <Badge size="extraSmall" label={BADGE_LABELS[status]} color={BADGE_STATUS_COLOR[status]} />
                {status === 'Passed' && <Badge size="extraSmall" {...BADGE_EXECUTED[`${executed}`]} />}
                <Badge size="extraSmall" label={BADGE_LABELS[type]} />
              </Stack>

              <Metric
                category="dao.proposal"
                label={t`Vote`}
                value={id}
                valueOptions={{ abbreviate: false, formatter: x => t`#${x}`, disableTooltip: true }}
              />

              <Metric
                category="dao.proposal"
                label={t`Time Left`}
                value={timestamp}
                valueOptions={{
                  abbreviate: false,
                  // The actual voting time is a string updated by a timer in a hook, and isn't a number that Metric requires.
                  // Also using `constant` to avoid violating the rules of React; a lambda like () => useHook would be bad.
                  formatter: constant(useVotingTimeLeft({ startDate: timestamp })),
                  disableTooltip: true,
                }}
              />
            </MetricsGrid>

            <Stack>
              <Typography variant="headingXsMedium" color="textTertiary">
                {t`Metadata`}
              </Typography>

              <Typography variant="bodyMRegular" sx={{ whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
                {truncate(metadata, { length: MAX_METADATA_LENGTH, separator: MAX_METADATA_SEPARATOR })}
              </Typography>
            </Stack>
          </Stack>
        </Grid>
        <Grid size={{ mobile: 12, tablet: 4 }}>
          <ProposalVoteStatusBox proposalData={proposalData} />
        </Grid>
      </Grid>
    </CardContent>
  </Card>
)
