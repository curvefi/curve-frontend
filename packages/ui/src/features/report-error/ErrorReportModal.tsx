import type { MouseEvent } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import type { Address } from '@primitives/address.utils'
import type { Nullish } from '@primitives/objects.utils'
import { ModalDialog } from '@ui/components/ModalDialog'
import { getErrorMessage } from '@ui/features/errors/errors.util'
import { useFormSync } from '@ui/features/forms/useFormSync'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { type ContactMethod, type ErrorContext, useErrorReportForm } from './useErrorReportForm'

const { Spacing } = SizesAndSpaces
const contactCopyByMethod: Record<ContactMethod, { label: string; placeholder: string }> = {
  email: { label: t`Email address`, placeholder: t`johnthellama@email.com` },
  telegram: { label: t`Telegram`, placeholder: '@johnthellama' },
  discord: { label: t`Discord`, placeholder: '@johnthellama' },
}

type ErrorReportModalProps = {
  isOpen: boolean
  onClose: () => void
  context: ErrorContext
  userAddress: Address | Nullish
}

export const ErrorReportModal = ({
  isOpen,
  onClose,
  context,
  userAddress,
}: ErrorReportModalProps & { userAddress?: Address | Nullish }) => {
  const { form, onSubmit, error, reset } = useErrorReportForm(context, onClose)
  const { address, contact, contactMethod, description } = form.values
  const { label, placeholder } = contactCopyByMethod[contactMethod]

  useFormSync(form, { address: userAddress ?? undefined }, isOpen && !!userAddress)

  return (
    <ModalDialog
      open={isOpen}
      onClose={onClose}
      onTransitionExited={reset}
      formProps={{ onSubmit }}
      title={t`Submit error report`}
      compact
      footer={
        <Stack sx={{ gap: Spacing.sm, flexGrow: 1 }}>
          {error && (
            <Alert severity="error">
              {getErrorMessage(error, t`Unable to submit error report. Please try again.`)}
            </Alert>
          )}
          <Button
            fullWidth
            type="submit"
            data-testid="submit-error-report-submit"
            variant="contained"
            loading={form.formState.isSubmitting}
            disabled={form.isDisabled}
          >
            {t`Submit report`}
          </Button>
        </Stack>
      }
      width="xl"
    >
      <Stack data-testid="submit-error-report-modal" sx={{ gap: Spacing.md, overflowY: 'auto', height: '100%' }}>
        <Stack>
          <Typography variant="bodyMBold" sx={{ color: 'text.primary' }}>
            {t`Seems like there's been an error T_T.`}
          </Typography>
          <Typography variant="bodySRegular" sx={{ color: 'text.secondary' }}>
            {t`We're on it. Want to speed things up? Share what happened below.`}
          </Typography>
        </Stack>

        <FormControl fullWidth>
          <FormLabel>{t`Address`}</FormLabel>
          <TextField
            fullWidth
            placeholder={t`0xab4ed...`}
            value={address ?? ''}
            onChange={event => form.update({ address: event.target.value }, { mode: 'immediate' })}
            slotProps={{ htmlInput: { 'data-testid': 'submit-error-report-address' } }}
          />
          <FormHelperText>{t`Submit your address so we can reproduce the issue`}</FormHelperText>
        </FormControl>

        <ToggleButtonGroup
          exclusive
          value={contactMethod}
          onChange={(_event: MouseEvent<HTMLElement>, nextValue: ContactMethod | null) => {
            if (!nextValue) return // ToggleButtonGroup sets null when clicking the selected value; keep the current selection.
            form.update({ contactMethod: nextValue }, { mode: 'immediate' })
          }}
          size="small"
          data-testid="submit-error-report-contact-method"
          aria-label={t`Contact method`}
        >
          <ToggleButton value="email">{t`Email`}</ToggleButton>
          <ToggleButton value="telegram">{t`Telegram`}</ToggleButton>
          <ToggleButton value="discord">{t`Discord`}</ToggleButton>
        </ToggleButtonGroup>

        <FormControl fullWidth>
          <FormLabel>{label}</FormLabel>
          <TextField
            fullWidth
            placeholder={placeholder}
            value={contact ?? ''}
            onChange={event => form.update({ contact: event.target.value }, { mode: 'immediate' })}
            slotProps={{
              htmlInput: { 'data-testid': 'submit-error-report-contact', 'aria-label': label || t`Contact` },
            }}
          />
          <FormHelperText>{t`We will only reach out if needed`}</FormHelperText>
        </FormControl>

        <FormControl fullWidth>
          <FormLabel>{t`What happened?`}</FormLabel>
          <TextField
            fullWidth
            multiline
            minRows={8}
            placeholder={t`I clicked on "X" and then hit "confirm"...`}
            value={description ?? ''}
            onChange={event => form.update({ description: event.target.value }, { mode: 'immediate' })}
            slotProps={{ htmlInput: { 'data-testid': 'submit-error-report-description' } }}
          />
        </FormControl>

        <Typography variant="bodySRegular" sx={{ color: 'text.tertiary' }}>
          {t`Error reports help us improve the product for everyone.`}
        </Typography>
      </Stack>
    </ModalDialog>
  )
}
