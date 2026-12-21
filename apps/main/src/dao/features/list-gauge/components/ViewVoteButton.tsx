import { createProposalKey } from '@/dao/utils/proposal'
import { daoPages } from '@evm-ui/shared/routes'
import Button from '@mui/material/Button'
import { RouterLink } from '@ui/components/RouterLink'
import { ArrowRightIcon } from '@ui/icons/ArrowRightIcon'
import { t } from '@ui/lib/i18n'

export const ViewVoteButton = ({ voteId }: { voteId: bigint }) => (
  <Button
    fullWidth
    component={RouterLink}
    href={daoPages.proposal({ proposalId: createProposalKey(Number(voteId), 'ownership') })}
    endIcon={<ArrowRightIcon />}
  >
    {t`View your vote`}
  </Button>
)
