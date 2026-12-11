import { test } from 'vest'
import type { Address } from '@primitives/address.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { useImpersonatedAddress } from '@ui/features/storage/useLocalStorage'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'

type ImpersonationFormValues = { address: string | undefined }

const validation = createValidationSuite(({ address }: ImpersonationFormValues) => {
  test('address', () => {
    enforce(address?.trim())
      .message(t`Address is required`)
      .isNotEmpty()
      .message(t`Invalid Ethereum address`)
      .isEvmAddress()
  })
})

export const useImpersonationForm = (onClose: () => void) => {
  const [address, setAddress] = useImpersonatedAddress()
  const inputs = useFormValues<ImpersonationFormValues>({ defaultValues: { address }, context: {} })
  const form = useFormValidation({ inputs, validation, computed: {}, isSubmitting: false })
  return {
    form,
    onSubmit: form.handleSubmit(({ address }) => {
      setAddress(address?.trim() as Address) // Validated by the suite.
      onClose()
    }),
  }
}
