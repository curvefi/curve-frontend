import { useConnection } from 'wagmi'
import { useTokenBalance } from '@evm-ui/hooks/useTokenBalance'
import { CRVUSD } from '@evm-ui/utils'
import { Chain } from '@primitives/network.utils'
import { getFieldError } from '@ui/features/forms/getFieldError'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { t } from '@ui/lib/i18n'
import { useSkipVoteMutation } from '../mutations/skip-vote.mutation'
import { useGaugeListing } from '../queries/gauge-listing.query'
import type { SkipVoteFormValues } from '../types'
import { skipVoteFormValidationSuite } from '../validation/skip-vote.validation'

export const useSkipVoteForm = (enabled: boolean) => {
  const { address: userAddress, chainId } = useConnection()
  const isMainnet = chainId === Chain.Ethereum
  const inputs = useFormValues<SkipVoteFormValues>({ defaultValues: { gaugeAddress: undefined }, context: {} })
  const listing = useGaugeListing(inputs.params, enabled && isMainnet)
  const balance = useTokenBalance({ chainId, userAddress, tokenAddress: CRVUSD.address }, enabled && isMainnet)
  const { onSubmit, isPending, isSuccess } = useSkipVoteMutation({ onReset: inputs.reset })

  const form = useFormValidation({
    inputs,
    validation: skipVoteFormValidationSuite,
    computed: { listing, balance },
    isSubmitting: isPending,
    disabled: !isMainnet,
  })

  const gaugeAddressError =
    userAddress && !isMainnet
      ? t`Switch to Ethereum to list a gauge`
      : form.error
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
