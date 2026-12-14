import { useConnection } from 'wagmi'
import { useScrvUsdDepositIsApproved } from '@/loan/entities/scrvusd-deposit-is-approved.query'
import { useScrvUsdDepositMutation } from '@/loan/entities/scrvusd-deposit.mutation'
import { useScrvUsdUserBalances } from '@/loan/entities/scrvusd-userBalances.query'
import {
  type ScrvUsdDepositFormValues,
  type ScrvUsdUserParams,
  scrvUsdDepositFormValidationSuite,
} from '@/loan/entities/scrvusd.validation'
import { type ChainId } from '@/loan/types/loan.types'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { mapQuery } from '@ui/features/queries/util'

const defaultValues = { depositAmount: undefined, approveInfinite: false }

export const useScrvUsdDepositForm = ({ chainId }: { chainId: ChainId }) => {
  const { address: userAddress } = useConnection()
  const inputs = useFormValues<ScrvUsdDepositFormValues, ScrvUsdUserParams>({
    defaultValues,
    context: { chainId, userAddress },
  })
  const userBalances = useScrvUsdUserBalances(inputs.params)
  const {
    onSubmit: onMutationSubmit,
    isPending,
    error,
  } = useScrvUsdDepositMutation({ chainId, userAddress, onReset: () => inputs.reset() })

  const max = { ...mapQuery(userBalances, ({ crvUSD }) => crvUSD), fieldName: 'maxDepositAmount' as const }
  const form = useFormValidation({
    inputs,
    validation: scrvUsdDepositFormValidationSuite,
    computed: { maxDepositAmount: max },
    isSubmitting: isPending,
    disabled: !userAddress,
  })
  const {
    params,
    values: { approveInfinite },
  } = form
  const isApproved = useScrvUsdDepositIsApproved(params, form.formState.isValid)

  return {
    form,
    params,
    approveInfinite,
    isApproved,
    isPending,
    isLoading: form.isLoading || isApproved.isLoading,
    isDisabled: form.isDisabled,
    userAddress,
    error: error ?? form.error,
    formErrors: form.formState.visibleErrors,
    max,
    onApproveInfiniteToggle: () => form.update({ approveInfinite: !approveInfinite }, { mode: 'immediate' }),
    onSubmit: form.handleSubmit(onMutationSubmit),
  }
}
