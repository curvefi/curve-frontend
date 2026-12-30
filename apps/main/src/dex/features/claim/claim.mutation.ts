import { useConfig, useConnection } from 'wagmi'
import { usePoolMutation } from '@/dex/mutations/usePoolMutation'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import type { PoolQuery } from '@evm-ui/queries/query-types'
import type { Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'
import { poolClaimMutationValidationSuite, type PoolClaimVariables } from './claim.validation'

const usePoolClaimMutation = ({
  chainId,
  poolAddress,
  action,
  pendingMessage,
}: PoolQuery & { action: 'claimCrv' | 'claimRewards'; pendingMessage: () => string }) => {
  const config = useConfig()
  const { address: userAddress } = useConnection()
  return usePoolMutation<PoolClaimVariables>({
    context: { chainId, poolAddress, userAddress },
    mutationKey: [{ name: action, chainId, poolAddress, userAddress }] as const,
    mutationFn: async (_, { pool }) => ({ hash: (await pool[action]()) as Hex }),
    validationSuite: poolClaimMutationValidationSuite,
    pendingMessage,
    successMessage: () => t`Claimed rewards!`,
    syncWithChain: (_, __, { tokenAddresses }, { userAddress }) =>
      invalidateTokenBalances(config, { chainId, userAddress, tokenAddresses }),
  })
}

export const usePoolClaimCrvMutation = (params: PoolQuery) =>
  usePoolClaimMutation({ ...params, action: 'claimCrv', pendingMessage: () => t`Claiming CRV rewards...` })

export const usePoolClaimRewardsMutation = (params: PoolQuery) =>
  usePoolClaimMutation({ ...params, action: 'claimRewards', pendingMessage: () => t`Claiming other rewards...` })
