import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import {
  usePoolClaimCrvEstimateGas,
  usePoolClaimRewardsEstimateGas,
} from '@/dex/queries/claim/claim-estimate-gas.query'
import { usePoolClaimableCrv, usePoolClaimableRewards } from '@/dex/queries/claim/pool-claimable.query'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import type { Address } from '@primitives/address.utils'
import { maybe, maybes, notFalsy, notFalsyArray } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { combineQueries, combineQueryState } from '@ui/features/queries/combine'
import { useChainedMutation } from '@ui/features/queries/mutations/useChainedMutation'
import { mapQuery, q } from '@ui/features/queries/util'
import type { RewardGroup } from '@ui/features/rewards/RewardsTable'
import { decimalMultiply, decimalSum } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { usePoolClaimCrvMutation, usePoolClaimRewardsMutation } from './claim.mutation'
import { type PoolClaimComputed, poolClaimFormValidationSuite } from './claim.validation'

export const usePoolClaim = () => {
  const { chainId, poolAddress, blockchainId, pool } = usePoolContext()
  const { address: userAddress } = useConnection()
  const inputs = useFormValues({ defaultValues: {}, context: { chainId, poolAddress, userAddress } })
  const { params } = inputs
  const crv = usePoolClaimableCrv(params)
  const rewards = usePoolClaimableRewards(params)
  const crvAddress = mapQuery(pool, pool => pool.curve.constants.ALIASES.crv as Address | undefined)
  const crvTokens = combineQueries([crvAddress, crv], (token, amount) =>
    notFalsy(Number(amount) > 0 && { token, symbol: 'CRV', amount }),
  )
  const otherTokens = mapQuery(rewards, tokens => tokens.filter(({ amount }) => Number(amount) > 0))
  const [crvParams, rewardParams] = [crvTokens, otherTokens].map(({ data }) =>
    maybe(data, tokens => ({ tokenAddresses: tokens.map(t => t.token) })),
  )
  const rates = useTokenUsdRates({
    chainId,
    tokenAddresses: [...new Set(notFalsyArray(crvParams?.tokenAddresses, rewardParams?.tokenAddresses))],
  })
  const claimCrv = usePoolClaimCrvMutation(params)
  const claimRewards = usePoolClaimRewardsMutation(params)
  const hasClaimableCrv = maybe(crvTokens.data, tokens => tokens.length > 0)
  const hasClaimableRewards = maybe(otherTokens.data, tokens => tokens.length > 0)
  const claimAll = useChainedMutation(
    hasClaimableCrv && crvParams && [claimCrv.mutateAsync, crvParams],
    hasClaimableRewards && rewardParams && [claimRewards.mutateAsync, rewardParams],
  )

  const form = useFormValidation<object, UserPoolParams, PoolClaimComputed>({
    inputs,
    validation: poolClaimFormValidationSuite,
    computed: {
      crv: mapQuery(crvTokens, () => crvParams?.tokenAddresses),
      rewards: mapQuery(otherTokens, () => rewardParams?.tokenAddresses),
    },
    isSubmitting: claimCrv.isPending || claimRewards.isPending || claimAll.isPending,
    disabled: !hasClaimableCrv && !hasClaimableRewards,
  })

  const { errors, visibleErrors } = form.formState
  const crvGas = usePoolClaimCrvEstimateGas(params, hasClaimableCrv)
  const rewardsGas = usePoolClaimRewardsEstimateGas(params, hasClaimableRewards)
  const groups: RewardGroup[] = notFalsy(
    maybes([crvTokens.data, crvParams], (rewards, variables) => ({
      id: 'crv',
      blockchainId,
      rewards,
      action: {
        label: t`Claim CRV`,
        onSubmit: () => claimCrv.mutate(variables),
        isLoading: claimCrv.isPending,
        isDisabled: !!errors.crv || claimAll.isPending,
      },
    })),
    maybes([otherTokens.data, rewardParams], (rewards, variables) => ({
      id: 'rewards',
      blockchainId,
      rewards,
      action: {
        label: t`Claim rewards`,
        onSubmit: () => claimRewards.mutate(variables),
        isLoading: claimRewards.isPending,
        isDisabled: !!errors.rewards || claimAll.isPending,
      },
    })),
  )
    .filter(group => group.rewards.length)
    .map(group => ({
      ...group,
      rewards: group.rewards.map(reward => ({
        ...reward,
        value: mapQuery(rates[reward.token], rate => decimalMultiply(reward.amount, rate)),
      })),
    }))
  const rewardUsdValues = groups.flatMap(group => group.rewards.map(reward => reward.value))
  const total = q({
    data: decimalSum(...rewardUsdValues.map(value => value.data)),
    ...combineQueryState(crvTokens, otherTokens, ...rewardUsdValues),
  })
  const rows = q({ data: groups, ...combineQueryState(crvTokens, otherTokens) })
  const submissionErrors = notFalsy(claimCrv.error, claimRewards.error)

  return {
    userAddress,
    submissionErrors,
    formErrors: visibleErrors,
    hasClaimableCrv,
    hasClaimableRewards,
    isVisible: !!rows.error || submissionErrors.length > 0 || groups.length > 0,
    crvGas: q(crvGas),
    rewardsGas: q(rewardsGas),
    rows,
    total,
    claimAll: {
      // disable claim all if any data is unset, the user can use the individual buttons
      isDisabled: [crv, rewards].some(q => q.data === undefined) || form.isDisabled,
      isLoading: claimAll.isPending,
      onSubmit: () => claimAll.mutate(),
    },
  }
}
