import { useState } from 'react'
import { zeroAddress } from 'viem'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import Button from '@mui/material/Button'
import FormControl from '@mui/material/FormControl'
import FormLabel from '@mui/material/FormLabel'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import type { Address } from '@primitives/address.utils'
import { ExternalLink } from '@ui/components/ExternalLink'
import { ModalDialog } from '@ui/components/ModalDialog'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { useCreateVoteForm } from '../hooks/useCreateVoteForm'
import { useSkipVoteForm } from '../hooks/useSkipVoteForm'
import { SkipPreviewMetrics, SkipSuccessMetrics, VoteSuccessMetrics } from './ListGaugeMetrics'
import { ListingOptions, type ListingOption } from './ListingOptions'
import { ViewVoteButton } from './ViewVoteButton'
import { VoteFields } from './VoteFields'

const { Spacing } = SizesAndSpaces

export const ListGaugeModal = ({
  open,
  onClose,
  onTransitionExited,
}: {
  open: boolean
  onClose: () => void
  onTransitionExited: () => void
}) => {
  const [option, setOption] = useState<ListingOption>('skip')
  const vote = useCreateVoteForm()
  const skip = useSkipVoteForm(option === 'skip' && open)

  const closeButton = <Button fullWidth onClick={onClose}>{t`Close`}</Button>

  const views = {
    vote: {
      fields: <VoteFields vote={vote} />,
      submit: { label: t`Create DAO vote`, testId: 'create-gauge-vote-submit', loading: vote.isPending },
      successMetrics: <VoteSuccessMetrics />,
      successAction: vote.voteId == null ? closeButton : <ViewVoteButton voteId={vote.voteId} />,
    },
    skip: {
      fields: <SkipPreviewMetrics />,
      submit: { label: t`List the gauge`, testId: 'list-gauge-submit', loading: skip.form.isLoading },
      successMetrics: <SkipSuccessMetrics />,
      successAction: closeButton,
    },
  }
  const { fields, submit, successMetrics, successAction } = views[option]
  const { form, gaugeAddressError, isPending, isDisabled, isSuccess, onSubmit } = { vote, skip }[option]

  return (
    <ModalDialog
      open={open}
      onClose={isPending ? undefined : onClose}
      onTransitionExited={onTransitionExited}
      title={t`List a gauge`}
      compact
      width="lg"
      // Custom styling because the Figma design slightly differs from the default theme styling.
      sx={{
        '& .MuiCardContent-root': { padding: Spacing.md },
        '& .MuiCardActions-root': {
          paddingInline: Spacing.md,
          paddingBlockEnd: Spacing.md,
          paddingBlockStart: 0,
          borderTop: 0,
        },
      }}
      formProps={isSuccess ? undefined : { onSubmit }}
      footer={
        isSuccess ? (
          successAction
        ) : (
          <Stack sx={{ width: '100%', alignItems: 'center' }}>
            <EvmFormButton fullWidth {...submit} disabled={isDisabled} pending={isPending} />
            <ExternalLink
              href="https://docs.curve.finance/protocol/gauge/incentive-routes"
              label={t`How gauge incentives work`}
            />
          </Stack>
        )
      }
    >
      {isSuccess ? (
        successMetrics
      ) : (
        <Stack spacing={Spacing.md}>
          <ListingOptions value={option} onChange={setOption} disabled={isPending} />
          <Stack spacing={Spacing.sm}>
            <FormControl fullWidth error={!!gaugeAddressError}>
              <FormLabel>{t`Add gauge address`}</FormLabel>
              <TextField
                id="gauge-address"
                fullWidth
                disabled={isPending}
                error={!!gaugeAddressError}
                helperText={gaugeAddressError}
                placeholder={zeroAddress}
                // React treats undefined as an uncontrolled input.
                value={form.values.gaugeAddress ?? ''}
                onChange={e => form.update({ gaugeAddress: e.target.value ? (e.target.value as Address) : undefined })}
              />
            </FormControl>
            {fields}
          </Stack>
        </Stack>
      )}
    </ModalDialog>
  )
}
