import { useConfig, useConnection } from 'wagmi'
import { usePoolMutation } from '@/dex/mutations/usePoolMutation'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import type { EmptyParams, PoolQuery } from '@evm-ui/queries/query-types'
import type { Address, Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'
import { poolClaimValidationSuite } from './claim.validation'

type PoolClaimOptions = PoolQuery & { tokenAddresses: Address[] }

const usePoolClaimMutation = ({
  chainId,
  poolAddress,
  action,
  tokenAddresses,
  pendingMessage,
}: PoolClaimOptions & { action: 'claimCrv' | 'claimRewards'; pendingMessage: () => string }) => {
  const config = useConfig()
  const { address: userAddress } = useConnection()
  return usePoolMutation<EmptyParams>({
    context: { chainId, poolAddress, userAddress },
    mutationKey: [{ name: action, chainId, poolAddress, userAddress }] as const,
    mutationFn: async (_, { pool }) => ({ hash: (await pool[action]()) as Hex }),
    validationSuite: poolClaimValidationSuite,
    pendingMessage,
    successMessage: () => t`Claimed rewards!`,
    syncWithChain: (_, __, ___, { userAddress }) =>
      invalidateTokenBalances(config, { chainId, userAddress, tokenAddresses }),
  })
}

export const usePoolClaimCrvMutation = (params: PoolClaimOptions) =>
  usePoolClaimMutation({ ...params, action: 'claimCrv', pendingMessage: () => t`Claiming CRV rewards...` })

export const usePoolClaimRewardsMutation = (params: PoolClaimOptions) =>
  usePoolClaimMutation({ ...params, action: 'claimRewards', pendingMessage: () => t`Claiming other rewards...` })
