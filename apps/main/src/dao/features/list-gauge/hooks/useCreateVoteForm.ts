import { useConnection } from 'wagmi'
import { useForm } from '@ui/features/forms'
import { getFieldError } from '@ui/features/forms/getFieldError'
import { usePinataJwt } from '@ui/features/storage/useLocalStorage'
import { t } from '@ui/lib/i18n'
import { useCreateVoteMutation } from '../mutations/create-vote.mutation'
import type { CreateVoteForm } from '../types'
import { createVoteFormValidationSuite } from '../validation/create-vote.validation'

export const useCreateVoteForm = () => {
  const [storedJwt, setStoredJwt] = usePinataJwt()
  const defaultValues: CreateVoteForm = {
    gaugeAddress: '',
    description: t`Add a gauge for the following pool: `,
    pinataJwt: storedJwt,
  }
  const form = useForm({ validation: createVoteFormValidationSuite, defaultValues })

  const {
    mutate,
    error,
    isPending: isCreatingVote,
    isSuccess,
    voteId,
  } = useCreateVoteMutation({ pinataJwt: form.values.pinataJwt, onReset: () => form.reset(defaultValues) })

  const { formState } = form
  const isPending = formState.isSubmitting || isCreatingVote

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
    isDisabled: !formState.isValid || isPending,
    onSubmit: form.handleSubmit(({ gaugeAddress, description }) => mutate({ gaugeAddress, description })),
    gaugeAddressError: getFieldError(formState, 'gaugeAddress')?.message,
    descriptionError: getFieldError(formState, 'description')?.message,
    pinataJwtError: getFieldError(formState, 'pinataJwt')?.message,
  }
}
