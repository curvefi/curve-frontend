import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import { getPoolDepositTokenAddresses, usePoolTokenDepositBalances } from '@/dex/hooks/usePoolTokenDepositBalances'
import { useTokenAlert } from '@/dex/hooks/useTokenAlert'
import { useUnstakeEstimateGas } from '@/dex/queries/stake/stake-estimate-gas.query'
import { useUserPoolShareQuery } from '@/dex/queries/user-pool-share.query'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { stakingFormValidationSuite } from '../stake.validation'
import type { StakingComputed, StakingFormValues } from '../types'
import { useUnstakeMutation } from '../unstake.mutation'
import { useStakingApr } from './useStakingApr'

export const useUnstakeForm = () => {
  const { chainId, poolAddress, pool, tokenAddressesAll } = usePoolContext()
  const { address: userAddress } = useConnection()
  const context = { chainId, poolAddress, userAddress }

  const inputs = useFormValues<StakingFormValues, UserPoolParams>({ defaultValues: { lpAmount: undefined }, context })

  const { hasGauge, gaugeTokenBalance: maxLpAmount } = usePoolTokenDepositBalances({
    chainId,
    userAddress,
    ...getPoolDepositTokenAddresses(pool.data),
  })
  const { crvApr, boost } = useStakingApr(context)

  const { mutate, isPending, error } = useUnstakeMutation({ ...context, onReset: inputs.reset })

  const form = useFormValidation<StakingFormValues, UserPoolParams, StakingComputed>({
    inputs,
    computed: { maxLpAmount },
    validation: stakingFormValidationSuite,
    isSubmitting: isPending,
    disabled: !hasGauge || !userAddress,
  })

  return {
    position: useUserPoolShareQuery(context),
    crvApr,
    boost,
    form,
    userAddress,
    maxLpAmount,
    tokenAlert: useTokenAlert(tokenAddressesAll.data),
    isPending,
    error,
    onSubmit: form.handleSubmit(({ lpAmount }) => mutate({ lpAmount: lpAmount! })),
    gas: useUnstakeEstimateGas(form.params),
    isLoading: form.isLoading,
  }
}
