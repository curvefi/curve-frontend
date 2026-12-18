import { test } from 'vest'
import { type Address, isAddressEqual } from '@primitives/address.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { type Query } from '@ui/features/queries/util'
import { useImpersonatedAddress, useRecentImpersonatedAddresses } from '@ui/features/storage/useLocalStorage'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'

export const IMPERSONATION_CONNECTOR_ID = 'impersonation'
const MAX_RECENT_ADDRESSES = 10

type ImpersonationFormValues = { address: string | undefined }
type ImpersonationComputedValues = { resolvedAddress: Address | undefined }

const validation = createValidationSuite(
  ({ address, resolvedAddress }: ImpersonationFormValues & ImpersonationComputedValues) => {
    test('address', () => {
      enforce(address?.trim())
        .message(t`Address is required`)
        .isNotEmpty()
    })
    test('resolvedAddress', () => {
      enforce(resolvedAddress)
        .message(t`No wallet address found`)
        .isTruthy()
    })
  },
)

export const useImpersonationForm = ({
  useAddress,
  onClose,
}: {
  onClose: () => void
  useAddress: (input: string | undefined) => Query<Address | null>
}) => {
  const [address, setAddress] = useImpersonatedAddress()
  const [recentAddresses, setRecentAddresses] = useRecentImpersonatedAddresses()

  const inputs = useFormValues<ImpersonationFormValues>({ defaultValues: { address }, context: {} })

  const form = useFormValidation({
    inputs,
    validation,
    computed: { resolvedAddress: useAddress(inputs.params.address?.trim()) },
    isSubmitting: false, // local storage update is immediate.
  })

  const startImpersonating = (newAddress: Address) => {
    setRecentAddresses(previous =>
      [newAddress, ...previous.filter(item => !isAddressEqual(item, newAddress))].slice(0, MAX_RECENT_ADDRESSES),
    )
    setAddress(newAddress)
    onClose()
  }
  return {
    form,
    recentAddresses,
    startImpersonating,
    onSubmit: form.handleSubmit(({ resolvedAddress }) => startImpersonating(resolvedAddress!)),
  }
}
