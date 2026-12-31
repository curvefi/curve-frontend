import { useConfig, useConnection } from 'wagmi'
import { usePoolMutation } from '@/dex/mutations/usePoolMutation'
import { fetchStakeIsApproved, invalidateStakeIsApproved } from '@/dex/queries/stake/stake-approved.query'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import type { PoolQuery } from '@evm-ui/queries/query-types'
import { waitForApproval } from '@evm-ui/utils'
import type { Address, Hex } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { t } from '@ui/lib/i18n'
import { stakingValidationSuite } from './stake.validation'

export const useStakeMutation = ({ chainId, poolAddress, onReset }: PoolQuery & { onReset: () => void }) => {
  const { address: userAddress } = useConnection()
  const config = useConfig()
  return usePoolMutation<{ lpAmount: Decimal }>({
    chainId,
    poolAddress,
    mutationKey: [{ name: 'stake', chainId, poolAddress, userAddress }],
    mutationFn: async ({ lpAmount }, { pool, userAddress }) => {
      await waitForApproval({
        isApproved: () => fetchStakeIsApproved({ chainId, poolAddress, userAddress, lpAmount }, { staleTime: 0 }),
        onApprove: async () => (await pool.stakeApprove(lpAmount)) as Hex[],
        message: t`Approved staking LP tokens`,
        config,
      })
      return { hash: (await pool.stake(lpAmount)) as Hex }
    },
    pendingMessage: () => t`Staking LP tokens...`,
    successMessage: () => t`LP tokens staked`,
    validationSuite: stakingValidationSuite,
    syncWithChain: (_, __, ___, { pool, userAddress }) =>
      Promise.all([
        invalidateTokenBalances(config, { chainId, userAddress, tokenAddresses: [pool.gauge.address as Address] }),
        invalidateStakeIsApproved({ chainId, poolAddress, userAddress }, { partial: true }),
      ]),
    onReset,
  })
}
