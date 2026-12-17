import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type Address, isAddressEqual } from '@primitives/address.utils'
import { ModalDialog } from '@ui/components/ModalDialog'
import { SelectableChip } from '@ui/components/SelectableChip'
import { useImpersonationForm } from '@ui/features/impersonation/useImpersonationForm'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

export type ImpersonationOptions = {
  placeholder: string
  isValidAddress: (address: string) => address is Address
  useAddressLabel: (address: Address) => string
}

const RecentAddressChip = ({
  address,
  useAddressLabel,
  ...props
}: Pick<ImpersonationOptions, 'useAddressLabel'> & { address: Address; selected: boolean; toggle: () => void }) => (
  <SelectableChip label={useAddressLabel(address)} title={address} {...props} />
)

export const ImpersonationDialog = ({
  onClose,
  placeholder,
  isValidAddress,
  useAddressLabel,
}: { onClose: () => void } & ImpersonationOptions) => {
  const { form, recentAddresses, onSubmit } = useImpersonationForm(onClose, isValidAddress)
  const { errors } = form.formState

  return (
    <ModalDialog
      compact
      open
      title={t`Impersonate an address`}
      onClose={onClose}
      formProps={{ onSubmit }}
      footer={
        <Button type="submit" disabled={form.isDisabled} fullWidth>
          {t`Start impersonating`}
        </Button>
      }
    >
      <Stack sx={{ gap: Spacing.md }}>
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
        {recentAddresses.length > 0 && (
          <Stack sx={{ gap: Spacing.xs }}>
            <Typography variant="bodySRegular" color="textSecondary">{t`Recently impersonated`}</Typography>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: Spacing.xs }}>
              {recentAddresses.map(address => (
                <RecentAddressChip
                  key={address}
                  address={address}
                  useAddressLabel={useAddressLabel}
                  selected={isAddressEqual(address, form.values.address)}
                  toggle={() => form.update({ address }, { mode: 'immediate' })}
                />
              ))}
            </Stack>
          </Stack>
        )}
      </Stack>
    </ModalDialog>
  )
}
