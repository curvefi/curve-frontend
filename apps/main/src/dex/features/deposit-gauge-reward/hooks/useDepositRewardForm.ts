import { useConnection } from 'wagmi'
import { useDepositReward } from '@/dex/entities/gauge/lib/reward-actions'
import { useDepositRewardEstimateGas } from '@/dex/entities/gauge/model/gauge-gas.query'
import { gaugeDepositRewardFormValidationSuite } from '@/dex/entities/gauge/model/gauge-validation'
import { useGaugeDepositRewardIsApproved } from '@/dex/entities/gauge/model/gauge.query'
import type { DepositRewardCalculatedValues, DepositRewardFormValues } from '@/dex/features/deposit-gauge-reward/types'
import { useTokenBalance } from '@evm-ui/hooks/useTokenBalance'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { TIME_FRAMES } from '@ui/lib/time'
import { usePoolContext } from '../../pool-context'

const defaultValues = { rewardTokenId: undefined, amount: undefined, epoch: TIME_FRAMES.WEEK } as const

export const useDepositRewardForm = () => {
  const { chainId, poolAddress, blockchainId } = usePoolContext()
  const { address: userAddress } = useConnection()
  const inputs = useFormValues<DepositRewardFormValues, UserPoolParams>({
    defaultValues,
    context: { chainId, poolAddress, userAddress },
  })
  const userBalance = useTokenBalance({ ...inputs.params, tokenAddress: inputs.params.rewardTokenId })
  const isApproved = useGaugeDepositRewardIsApproved({ ...inputs.params, userBalance: userBalance.data })

  const { onSubmit, isPending, error } = useDepositReward({ chainId, poolAddress, onReset: inputs.reset })

  const form = useFormValidation<DepositRewardFormValues, UserPoolParams, DepositRewardCalculatedValues>({
    inputs,
    validation: gaugeDepositRewardFormValidationSuite,
    computed: { userBalance },
    isSubmitting: isPending,
    disabled: isApproved.isLoading,
  })
  const { amount } = form.values
  const gas = useDepositRewardEstimateGas(form.params)
  const { data: tokenUsdRate } = useTokenUsdRate({ chainId, tokenAddress: inputs.values.rewardTokenId })

  return {
    chainId,
    poolAddress,
    blockchainId,
    userAddress,
    userBalance,
    isApproved,
    onSubmit,
    isPending,
    error,
    form,
    amount,
    gas,
    tokenUsdRate,
  }
}
