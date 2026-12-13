import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { ModalDialog } from '@ui/components/ModalDialog'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { type ImpersonationOptions, useImpersonationForm } from './useImpersonationForm'

export const ImpersonationDialog = ({
  onClose,
  placeholder = '0x…',
  ...options
}: { onClose: () => void } & ImpersonationOptions) => {
  const { form, onSubmit } = useImpersonationForm(onClose, options)
  const { errors } = form.formState

  return (
    <ModalDialog
      compact
      open
      title={t`Impersonate an address`}
      onClose={onClose}
      formProps={{ onSubmit }}
      footer={
        <Button type="submit" disabled={form.isDisabled} sx={{ width: '100%' }}>
          {t`Start impersonating`}
        </Button>
      }
    >
      <Stack sx={{ gap: SizesAndSpaces.Spacing.md }}>
        <Typography>{t`View Curve as another address. Impersonation is read-only: you cannot sign messages or send transactions.`}</Typography>
        <TextField
          autoFocus
          fullWidth
          label={t`Wallet address`}
          placeholder={placeholder}
          value={form.values.address}
          onChange={event => form.update({ address: event.target.value })}
          error={!!errors.address}
          helperText={errors.address?.message}
        />
      </Stack>
    </ModalDialog>
  )
}
