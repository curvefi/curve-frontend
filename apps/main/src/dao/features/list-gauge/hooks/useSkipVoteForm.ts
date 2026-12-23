import { useConnection } from 'wagmi'
import { useTokenBalance } from '@evm-ui/hooks/useTokenBalance'
import { CRVUSD } from '@evm-ui/utils'
import { getFieldError } from '@ui/features/forms/getFieldError'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { t } from '@ui/lib/i18n'
import { useSkipVoteMutation } from '../mutations/skip-vote.mutation'
import { useGaugeListingEligibility } from '../queries/gauge-listing-eligibility.query'
import { useGaugeListingFee } from '../queries/gauge-listing-fee.query'
import type { SkipVoteFormValues } from '../types'
import { skipVoteFormValidationSuite } from '../validation/skip-vote.validation'

export const useSkipVoteForm = (enabled: boolean) => {
  const { address: userAddress, chainId } = useConnection()
  const inputs = useFormValues<SkipVoteFormValues>({ defaultValues: { gaugeAddress: undefined }, context: {} })
  const listing = useGaugeListingEligibility(inputs.params, enabled)
  const fee = useGaugeListingFee({}, enabled)
  const balance = useTokenBalance({ chainId, userAddress, tokenAddress: CRVUSD.address }, enabled)
  const { onSubmit, isPending, isSuccess } = useSkipVoteMutation({ onReset: inputs.reset })

  const form = useFormValidation({
    inputs,
    validation: skipVoteFormValidationSuite,
    computed: { listing, fee, balance },
    isSubmitting: isPending,
  })

  const gaugeAddressError = form.error
    ? t`Unable to verify this gauge. Please try again.`
    : getFieldError(form.formState, 'gaugeAddress', listing.data ? ['listing', 'balance'] : [])?.message

  return {
    form,
    isPending,
    isSuccess,
    isDisabled: form.isDisabled,
    onSubmit: form.handleSubmit(onSubmit),
    gaugeAddressError: !inputs.isDebouncing && form.isTouched('gaugeAddress') ? gaugeAddressError : undefined,
  }
}
