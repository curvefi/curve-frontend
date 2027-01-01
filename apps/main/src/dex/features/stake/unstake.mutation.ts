import { useConfig, useConnection } from 'wagmi'
import { usePoolMutation } from '@/dex/mutations/usePoolMutation'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import type { PoolQuery } from '@evm-ui/queries/query-types'
import type { Address, Hex } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { t } from '@ui/lib/i18n'
import { stakingValidationSuite } from './stake.validation'

export const useUnstakeMutation = ({ chainId, poolAddress, onReset }: PoolQuery & { onReset?: () => void }) => {
  const { address: userAddress } = useConnection()
  const config = useConfig()
  return usePoolMutation<{ lpAmount: Decimal }>({
    chainId,
    poolAddress,
    mutationKey: [{ name: 'unstake', chainId, poolAddress, userAddress }],
    mutationFn: async ({ lpAmount }, { pool }) => ({ hash: (await pool.unstake(lpAmount)) as Hex }),
    pendingMessage: () => t`Unstaking LP tokens...`,
    successMessage: () => t`LP tokens unstaked`,
    validationSuite: stakingValidationSuite,
    syncWithChain: (_, __, ___, { pool, userAddress }) =>
      invalidateTokenBalances(config, { chainId, userAddress, tokenAddresses: [pool.gauge.address as Address] }),
    onReset,
  })
}
