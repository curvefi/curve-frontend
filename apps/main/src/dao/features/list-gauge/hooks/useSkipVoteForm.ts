import { mainnet } from 'viem/chains'
import { useConnection } from 'wagmi'
import type { UserParams } from '@evm-ui/queries/query-types'
import { notFalsy } from '@primitives/objects.utils'
import { getFieldError } from '@ui/features/forms/getFieldError'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { t } from '@ui/lib/i18n'
import { useSkipVoteMutation } from '../mutations/skip-vote.mutation'
import { useGaugeListing } from '../queries/gauge-listing.query'
import type { SkipVoteFormValues } from '../types'
import { skipVoteValidationSuite } from '../validation/skip-vote.validation'

export const useSkipVoteForm = (enabled: boolean) => {
  const { address: userAddress, chainId } = useConnection()
  const inputs = useFormValues<SkipVoteFormValues, UserParams>({
    defaultValues: { gaugeAddress: undefined },
    context: { userAddress },
  })
  const listing = useGaugeListing(inputs.params, enabled && chainId === mainnet.id)
  const { onSubmit, isPending, isSuccess } = useSkipVoteMutation({ onReset: inputs.reset })

  const form = useFormValidation({
    inputs,
    validation: skipVoteValidationSuite,
    computed: { listing },
    isSubmitting: isPending,
    disabled: !userAddress || chainId !== mainnet.id || !!listing.error || listing.isFetching,
  })

  const gaugeAddressError =
    userAddress && chainId !== mainnet.id
      ? t`Switch to Ethereum to list a gauge`
      : form.error
        ? t`Unable to verify this gauge. Please try again.`
        : getFieldError(form.formState, 'gaugeAddress', notFalsy(listing.data && 'listing'))?.message

  return {
    form,
    isPending,
    isSuccess,
    isDisabled: form.isDisabled,
    submitLabel: listing.data?.isApproved ? t`List the gauge` : t`Approve crvUSD and list the gauge`,
    onSubmit: form.handleSubmit(onSubmit),
    gaugeAddressError: !inputs.isDebouncing && form.isTouched('gaugeAddress') ? gaugeAddressError : undefined,
  }
}
