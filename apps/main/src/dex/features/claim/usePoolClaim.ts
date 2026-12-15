import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import {
  usePoolClaimCrvEstimateGas,
  usePoolClaimRewardsEstimateGas,
} from '@/dex/queries/claim/claim-estimate-gas.query'
import { usePoolClaimableCrv, usePoolClaimableRewards } from '@/dex/queries/claim/pool-claimable.query'
import { useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import type { Address } from '@primitives/address.utils'
import { notFalsy } from '@primitives/objects.utils'
import { combineQueries, combineQueryState } from '@ui/features/queries/combine'
import { useChainedMutation } from '@ui/features/queries/mutations/useChainedMutation'
import { mapQuery, q } from '@ui/features/queries/util'
import type { RewardGroup } from '@ui/features/rewards/RewardsTable'
import { decimalMultiply, decimalSum } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { usePoolClaimCrvMutation, usePoolClaimRewardsMutation } from './claim.mutation'

export const usePoolClaim = () => {
  const { chainId, poolAddress, blockchainId, pool } = usePoolContext()
  const { address: userAddress } = useConnection()
  const params = { chainId, poolAddress, userAddress }
  const crv = usePoolClaimableCrv(params)
  const rewards = usePoolClaimableRewards(params)
  const crvAddress = pool.data?.curve.constants.ALIASES.crv as Address | undefined
  const crvTokens = notFalsy(
    crvAddress && crv.data && Number(crv.data) > 0 && { token: crvAddress, symbol: 'CRV', amount: crv.data },
  )
  const otherTokens = rewards.data?.filter(({ amount }) => Number(amount) > 0) ?? []
  const tokenAddresses = [...new Set([...crvTokens, ...otherTokens].map(({ token }) => token))]
  const rates = useTokenUsdRates({ chainId, tokenAddresses })
  const {
    mutate: claimCrv,
    isPending: isClaimingCrv,
    error: crvError,
  } = usePoolClaimCrvMutation({ ...params, tokenAddresses: notFalsy(crvAddress) })
  const {
    mutate: claimRewards,
    isPending: isClaimingRewards,
    error: rewardsError,
  } = usePoolClaimRewardsMutation({ ...params, tokenAddresses: otherTokens.map(({ token }) => token) })
  const hasClaimableCrv = !!crvTokens.length && !crv.error
  const hasClaimableRewards = !!otherTokens.length && !rewards.error
  const { mutate: claimAll, isPending: isClaimingAll } = useChainedMutation(
    hasClaimableCrv && [claimCrv, {}],
    hasClaimableRewards && [claimRewards, {}],
  )
  const crvGas = usePoolClaimCrvEstimateGas(params, hasClaimableCrv)
  const rewardsGas = usePoolClaimRewardsEstimateGas(params, hasClaimableRewards)
  const groups: RewardGroup[] = [
    {
      id: 'crv',
      blockchainId,
      rewards: crvTokens,
      action: {
        label: t`Claim CRV`,
        onSubmit: () => claimCrv({}),
        isLoading: isClaimingCrv,
        isDisabled: !hasClaimableCrv || isClaimingAll,
      },
    },
    {
      id: 'rewards',
      blockchainId,
      rewards: otherTokens,
      action: {
        label: t`Claim rewards`,
        onSubmit: () => claimRewards({}),
        isLoading: isClaimingRewards,
        isDisabled: !hasClaimableRewards || isClaimingAll,
      },
    },
  ]
    .filter(group => group.rewards.length)
    .map(group => ({
      ...group,
      rewards: group.rewards.map(reward => ({
        ...reward,
        value: mapQuery(rates[reward.token], rate => decimalMultiply(reward.amount, rate)),
      })),
    }))
  const total = combineQueries(
    groups.flatMap(group => group.rewards.map(reward => reward.value)),
    decimalSum,
  )
  const { error: queryError } = combineQueryState(crv, rewards, total, crvGas, rewardsGas)
  const { isLoading } = combineQueryState(crv, rewards)
  const error = crvError ?? rewardsError ?? queryError

  return {
    hasClaimableCrv,
    hasClaimableRewards,
    isVisible: !!error || groups.length > 0,
    crvGas: q(crvGas),
    rewardsGas: q(rewardsGas),
    rows: q({ data: groups, isLoading, error }),
    total: combineQueries([crv, rewards, total], (_, __, value) => value),
    claimAll: {
      isDisabled: isLoading || isClaimingCrv || isClaimingRewards || (!hasClaimableCrv && !hasClaimableRewards),
      isLoading: isClaimingAll,
      onSubmit: () => claimAll(),
    },
  }
}
