import { useConnection } from 'wagmi'
import { getFieldError } from '@ui/features/forms/getFieldError'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { usePinataJwt } from '@ui/features/storage/useLocalStorage'
import { t } from '@ui/lib/i18n'
import { useCreateVoteMutation } from '../mutations/create-vote.mutation'
import type { CreateVoteForm } from '../types'
import { createVoteFormValidationSuite } from '../validation/create-vote.validation'

export const useCreateVoteForm = () => {
  const [storedJwt, setStoredJwt] = usePinataJwt()
  const defaultValues = {
    gaugeAddress: undefined,
    description: t`Add a gauge for the following pool: `,
    pinataJwt: storedJwt,
  }
  const inputs = useFormValues<CreateVoteForm>({ defaultValues, context: {} })
  const { onSubmit, error, isPending, isSuccess, voteId } = useCreateVoteMutation({
    pinataJwt: inputs.values.pinataJwt,
    onReset: () => inputs.reset(defaultValues),
  })

  const form = useFormValidation({
    inputs,
    validation: createVoteFormValidationSuite,
    computed: {},
    isSubmitting: isPending,
  })
  const { formState } = form

  return {
    form,
    error,
    userAddress: useConnection().address,
    setPinataJwt: (pinataJwt: string) => {
      form.update({ pinataJwt })
      setStoredJwt(pinataJwt)
    },
    isPending,
    isSuccess,
    voteId,
    isDisabled: form.isDisabled,
    onSubmit: form.handleSubmit(onSubmit),
    gaugeAddressError: getFieldError(formState, 'gaugeAddress')?.message,
    descriptionError: getFieldError(formState, 'description')?.message,
    pinataJwtError: getFieldError(formState, 'pinataJwt')?.message,
  }
}
