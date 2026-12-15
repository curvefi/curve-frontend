import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import {
  usePoolClaimCrvEstimateGas,
  usePoolClaimRewardsEstimateGas,
} from '@/dex/queries/claim/claim-estimate-gas.query'
import { usePoolClaimableCrv, usePoolClaimableRewards } from '@/dex/queries/claim/pool-claimable.query'
import { useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import type { Address } from '@primitives/address.utils'
import { maybe, notFalsy, notFalsyArray } from '@primitives/objects.utils'
import { combineQueries, combineQueryState } from '@ui/features/queries/combine'
import { useChainedMutation } from '@ui/features/queries/mutations/useChainedMutation'
import { mapQuery, q } from '@ui/features/queries/util'
import type { RewardGroup } from '@ui/features/rewards/RewardsTable'
import { decimalMultiply, decimalSum } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { usePoolClaimCrvMutation, usePoolClaimRewardsMutation } from './claim.mutation'
import type { PoolClaimVariables } from './claim.validation'

export const usePoolClaim = () => {
  const { chainId, poolAddress, blockchainId, pool } = usePoolContext()
  const { address: userAddress } = useConnection()
  const params = { chainId, poolAddress, userAddress }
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
  const { mutate: claimCrv, isPending: isClaimingCrv, error: crvError } = usePoolClaimCrvMutation(params)
  const {
    mutate: claimRewards,
    isPending: isClaimingRewards,
    error: rewardsError,
  } = usePoolClaimRewardsMutation(params)
  const hasClaimableCrv = maybe(crvTokens.data, tokens => tokens.length > 0)
  const hasClaimableRewards = maybe(otherTokens.data, tokens => tokens.length > 0)
  const { mutate: claimAll, isPending: isClaimingAll } = useChainedMutation(
    hasClaimableCrv && [claimCrv, crvParams as PoolClaimVariables],
    hasClaimableRewards && [claimRewards, rewardParams as PoolClaimVariables],
  )
  const crvGas = usePoolClaimCrvEstimateGas(params, hasClaimableCrv)
  const rewardsGas = usePoolClaimRewardsEstimateGas(params, hasClaimableRewards)
  const groups: RewardGroup[] = notFalsy(
    maybe(crvTokens.data, rewards => ({
      id: 'crv',
      blockchainId,
      rewards,
      action: {
        label: t`Claim CRV`,
        onSubmit: () => claimCrv(crvParams as PoolClaimVariables),
        isLoading: isClaimingCrv,
        isDisabled: !hasClaimableCrv || isClaimingAll,
      },
    })),
    maybe(otherTokens.data, rewards => ({
      id: 'rewards',
      blockchainId,
      rewards,
      action: {
        label: t`Claim rewards`,
        onSubmit: () => claimRewards(rewardParams as PoolClaimVariables),
        isLoading: isClaimingRewards,
        isDisabled: !hasClaimableRewards || isClaimingAll,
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
  const isLoading = crvTokens.isLoading || otherTokens.isLoading
  const error = crvError ?? rewardsError ?? total.error ?? crvGas.error ?? rewardsGas.error

  return {
    hasClaimableCrv,
    hasClaimableRewards,
    isVisible: !!error || groups.length > 0,
    crvGas: q(crvGas),
    rewardsGas: q(rewardsGas),
    rows: q({ data: groups, isLoading, error }),
    total,
    claimAll: {
      isDisabled: isLoading || isClaimingCrv || isClaimingRewards || (!hasClaimableCrv && !hasClaimableRewards),
      isLoading: isClaimingAll,
      onSubmit: () => claimAll(),
    },
  }
}
