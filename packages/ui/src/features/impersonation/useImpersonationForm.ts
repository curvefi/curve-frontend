import { useMemo } from 'react'
import { test } from 'vest'
import { type Address, EVM_ADDRESS_HEX_PATTERN } from '@primitives/address.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { useImpersonatedAddress } from '@ui/features/storage/useLocalStorage'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'

export const IMPERSONATION_CONNECTOR_ID = 'impersonation'

type ImpersonationFormValues = { address: string | undefined }

export type ImpersonationOptions = { placeholder?: string; isValidAddress?: (address: string) => boolean }
const isEvmAddress = (address: string) => EVM_ADDRESS_HEX_PATTERN.test(address)

export const useImpersonationForm = (onClose: () => void, { isValidAddress = isEvmAddress }: ImpersonationOptions) => {
  const [storedAddress, setAddress] = useImpersonatedAddress()
  const validation = useMemo(
    () =>
      createValidationSuite(({ address }: ImpersonationFormValues) => {
        test('address', () => {
          enforce(address?.trim())
            .message(t`Address is required`)
            .isNotEmpty()
          enforce(isValidAddress(address?.trim() ?? ''))
            .message(t`Invalid wallet address`)
            .isTruthy()
        })
      }),
    [isValidAddress],
  )
  const inputs = useFormValues<ImpersonationFormValues>({ defaultValues: { address: storedAddress }, context: {} })
  const form = useFormValidation({ inputs, validation, computed: {}, isSubmitting: false })
  return {
    form,
    onSubmit: form.handleSubmit(({ address }) => {
      setAddress(address?.trim() as Address) // Validated by the suite.
      onClose()
    }),
  }
}
