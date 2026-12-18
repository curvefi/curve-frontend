import { test } from 'vest'
import { type Address, isAddressEqual } from '@primitives/address.utils'
import { maybe } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { useImpersonatedAddress, useRecentImpersonatedAddresses } from '@ui/features/storage/useLocalStorage'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'

export const IMPERSONATION_CONNECTOR_ID = 'impersonation'
const MAX_RECENT_ADDRESSES = 10

type ImpersonationFormValues = { address: string | undefined }

const validateImpersonation = (isValidAddress: (address: string) => address is Address) =>
  createValidationSuite(({ address }: ImpersonationFormValues) => {
    test('address', () => {
      const trimmed = address?.trim()
      enforce(trimmed)
        .message(t`Address is required`)
        .isNotEmpty()
      enforce(maybe(trimmed, isValidAddress))
        .message(t`Invalid wallet address`)
        .isTruthy()
    })
  })

export const useImpersonationForm = (onClose: () => void, isValidAddress: (address: string) => address is Address) => {
  const [address, setAddress] = useImpersonatedAddress()
  const [recentAddresses, setRecentAddresses] = useRecentImpersonatedAddresses()

  const inputs = useFormValues<ImpersonationFormValues>({ defaultValues: { address }, context: {} })
  const form = useFormValidation({
    inputs,
    validation: validateImpersonation(isValidAddress),
    computed: {},
    isSubmitting: false, // local storage update is immediate.
  })
  const startImpersonating = ({ address }: ImpersonationFormValues) => {
    const newAddress = address!.trim() as Address // Validated by the suite.
    setRecentAddresses(previous =>
      [newAddress, ...previous.filter(item => !isAddressEqual(item, newAddress))].slice(0, MAX_RECENT_ADDRESSES),
    )
    setAddress(newAddress)
    onClose()
  }
  return { form, recentAddresses, startImpersonating, onSubmit: form.handleSubmit(startImpersonating) }
}
