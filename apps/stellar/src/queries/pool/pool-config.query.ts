import type { StellarContract } from '@/stellar/features/connect-wallet/address'
import { readContract } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import type { PoolQuery, PoolParams } from '@/stellar/queries/query-types'
import { poolValidationSuite } from '@/stellar/queries/validation/pool.validation'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { fromWei } from '@ui/lib/decimal'

type PoolConfig = {
  n_coins: number
  tokens: StellarContract[]
  factory: StellarContract
  initial_a: bigint
  future_a: bigint
  initial_a_time: bigint
  future_a_time: bigint
  fee: bigint
  admin_fee: bigint
  offpeg_fee_multiplier: bigint
  rates: bigint[]
  min_locked_liquidity: bigint
}

export const { useQuery: usePoolConfig, fetchQuery: fetchPoolConfig } = queryFactory({
  queryKey: ({ network, pool }: PoolParams) => ({ name: 'config', network, pool }) as const,
  queryFn: async ({ network, pool }: PoolQuery) => {
    const config = await readContract<PoolConfig>({ network, contractId: pool, method: 'config' })
    return { ...config, seedLock: fromWei(config.min_locked_liquidity, LP_TOKEN_DECIMALS) }
  },
  category: 'dex.poolParams',
  validationSuite: poolValidationSuite,
})
