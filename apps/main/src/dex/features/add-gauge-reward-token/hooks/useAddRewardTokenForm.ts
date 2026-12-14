import { useConnection } from 'wagmi'
import { useAddRewardToken } from '@/dex/entities/gauge/lib/reward-actions'
import { useAddRewardTokenEstimateGas } from '@/dex/entities/gauge/model/gauge-gas.query'
import { gaugeAddRewardFormValidationSuite } from '@/dex/entities/gauge/model/gauge-validation'
import { useGaugeRewardsDistributors, useIsDepositRewardAvailable } from '@/dex/entities/gauge/model/gauge.query'
import type { AddRewardFormValues } from '@/dex/features/add-gauge-reward-token/types'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { useFormSync } from '@ui/features/forms'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { usePoolContext } from '../../pool-context'

export const useAddRewardTokenForm = () => {
  const { chainId, poolAddress } = usePoolContext()
  const { address: userAddress } = useConnection()
  const inputs = useFormValues<AddRewardFormValues, UserPoolParams>({
    defaultValues: { rewardTokenId: undefined, distributorId: undefined },
    context: { chainId, poolAddress, userAddress },
  })
  const distributors = useGaugeRewardsDistributors(inputs.params)
  const rewardsAvailable = useIsDepositRewardAvailable(inputs.params)
  const { onSubmit, isPending, error } = useAddRewardToken({
    chainId,
    poolAddress,
    onReset: () => inputs.reset({ rewardTokenId: undefined }), // keep distributor in case of adding multiple rewards
  })

  const disabled = distributors.isLoading || rewardsAvailable.isLoading || !rewardsAvailable.data
  const form = useFormValidation({
    inputs,
    validation: gaugeAddRewardFormValidationSuite,
    computed: {},
    isSubmitting: isPending,
    disabled,
  })
  useFormSync(form, { distributorId: userAddress }, !!userAddress && !form.isTouched('distributorId'))

  const gas = useAddRewardTokenEstimateGas(form.params, form.formState.isValid)
  const isLoading = form.isLoading || distributors.isLoading || rewardsAvailable.isLoading
  const inputDisabled = disabled || isPending

  return { chainId, poolAddress, userAddress, onSubmit, error, form, gas, isLoading, inputDisabled }
}
