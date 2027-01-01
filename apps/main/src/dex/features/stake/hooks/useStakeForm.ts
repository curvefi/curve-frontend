import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import { getPoolDepositTokenAddresses, usePoolTokenDepositBalances } from '@/dex/hooks/usePoolTokenDepositBalances'
import { useTokenAlert } from '@/dex/hooks/useTokenAlert'
import { useStakeIsApproved } from '@/dex/queries/stake/stake-approved.query'
import { useStakeEstimateGas } from '@/dex/queries/stake/stake-estimate-gas.query'
import { useUserPoolShareQuery } from '@/dex/queries/user-pool-share.query'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { useStakeMutation } from '../stake.mutation'
import { stakingFormValidationSuite } from '../stake.validation'
import type { StakingComputed, StakingFormValues } from '../types'
import { useStakingApr } from './useStakingApr'

export const useStakeForm = () => {
  const { chainId, poolAddress, pool, tokenAddressesAll } = usePoolContext()
  const { address: userAddress } = useConnection()
  const context = { chainId, poolAddress, userAddress }

  const inputs = useFormValues<StakingFormValues, UserPoolParams>({ defaultValues: { lpAmount: undefined }, context })

  const { hasGauge, lpTokenBalance: maxLpAmount } = usePoolTokenDepositBalances({
    chainId,
    userAddress,
    ...getPoolDepositTokenAddresses(pool.data),
  })
  const { crvApr, boost, gaugeStatus } = useStakingApr(context)

  const { mutate, isPending, error } = useStakeMutation({ ...context, onReset: inputs.reset })

  const form = useFormValidation<StakingFormValues, UserPoolParams, StakingComputed>({
    inputs,
    computed: { maxLpAmount },
    validation: stakingFormValidationSuite,
    isSubmitting: isPending,
    disabled: !hasGauge || !userAddress,
  })
  const approved = useStakeIsApproved(form.params)

  return {
    position: useUserPoolShareQuery(context),
    crvApr,
    boost,
    gaugeStatus,
    form,
    userAddress,
    maxLpAmount,
    tokenAlert: useTokenAlert(tokenAddressesAll.data),
    isPending,
    error,
    onSubmit: form.handleSubmit(({ lpAmount }) => mutate({ lpAmount: lpAmount! })),
    gas: useStakeEstimateGas(form.params),
    requiresApproval: approved.data === false,
    isLoading: form.isLoading || approved.isLoading,
  }
}
