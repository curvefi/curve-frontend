import { useConnection } from 'wagmi'
import { useScrvUsdUserBalances } from '@/loan/entities/scrvusd-userBalances.query'
import { useScrvUsdWithdrawMutation } from '@/loan/entities/scrvusd-withdraw.mutation'
import {
  type ScrvUsdUserParams,
  type ScrvUsdWithdrawFormValues,
  scrvUsdWithdrawFormValidationSuite,
} from '@/loan/entities/scrvusd.validation'
import type { ChainId } from '@/loan/types/loan.types'
import { maybes } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { mapQuery } from '@ui/features/queries/util'
import { decimalEqual } from '@ui/lib/decimal'

const defaultValues = { withdrawAmount: undefined }

export const useScrvUsdWithdrawForm = ({ chainId }: { chainId: ChainId }) => {
  const { address: userAddress } = useConnection()
  const inputs = useFormValues<ScrvUsdWithdrawFormValues, ScrvUsdUserParams>({
    defaultValues,
    context: { chainId, userAddress },
  })
  const userBalances = useScrvUsdUserBalances(inputs.params)
  const {
    onSubmit: onMutationSubmit,
    isPending,
    error,
  } = useScrvUsdWithdrawMutation({ chainId, userAddress, onReset: () => inputs.reset(defaultValues) })
  const max = { ...mapQuery(userBalances, ({ scrvUSD }) => scrvUSD), fieldName: 'maxWithdrawAmount' as const }

  const form = useFormValidation({
    inputs,
    validation: scrvUsdWithdrawFormValidationSuite,
    computed: {
      maxWithdrawAmount: max,
      isFull: mapQuery(max, max => maybes([inputs.values.withdrawAmount, max], decimalEqual)),
    },
    isSubmitting: isPending,
    disabled: !userAddress,
  })

  return {
    form,
    params: form.params,
    isPending,
    isLoading: form.isLoading,
    isDisabled: form.isDisabled,
    userAddress,
    error: error ?? form.error,
    formErrors: form.formState.visibleErrors,
    max,
    positionBalance: mapQuery(userBalances, ({ scrvUSD }) => scrvUSD),
    onSubmit: form.handleSubmit(onMutationSubmit),
  }
}
