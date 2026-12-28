import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type Address, isAddressEqual } from '@primitives/address.utils'
import { notFalsy } from '@primitives/objects.utils'
import { ModalDialog } from '@ui/components/ModalDialog'
import { SelectableChip } from '@ui/components/SelectableChip'
import { getFieldError } from '@ui/features/forms/getFieldError'
import { useImpersonationForm } from '@ui/features/impersonation/useImpersonationForm'
import { type QueryProp } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

const RecentAddressChip = ({
  address,
  useAddressLabel,
  selected,
  toggle,
}: {
  useAddressLabel: (address: Address) => QueryProp<string>
  address: Address
  selected: boolean
  toggle: () => void
}) => (
  <SelectableChip
    label={useAddressLabel(address).data ?? address}
    title={address}
    selected={selected}
    toggle={toggle}
  />
)

export const ImpersonationDialog = ({
  onClose,
  placeholder,
  useAddress,
  useAddressLabel,
}: {
  onClose: () => void
  useAddress: (input: string | undefined) => QueryProp<Address | null>
  useAddressLabel: (address: Address) => QueryProp<string>
  placeholder: string
}) => {
  const { form, recentAddresses, startImpersonating, onSubmit } = useImpersonationForm({ onClose, useAddress })
  const { formState, isDisabled, update, values, params } = form
  const relatedFields = notFalsy(params.resolvedAddress != null && 'resolvedAddress')
  const error = getFieldError(formState, 'address', relatedFields) ?? form.error
  return (
    <ModalDialog
      compact
      open
      title={t`Impersonate an address`}
      onClose={onClose}
      formProps={{ onSubmit }}
      footer={
        <Button type="submit" disabled={isDisabled} fullWidth>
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
          value={values.address ?? ''}
          onChange={event => update({ address: event.target.value })}
          error={!!error}
          helperText={error?.message ?? (params.resolvedAddress !== values.address?.trim() && params.resolvedAddress)}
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
                  selected={isAddressEqual(address, values.address)}
                  toggle={() => startImpersonating(address)}
                />
              ))}
            </Stack>
          </Stack>
        )}
      </Stack>
    </ModalDialog>
  )
}
