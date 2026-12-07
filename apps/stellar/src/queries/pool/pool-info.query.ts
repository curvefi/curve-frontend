import type { StellarContract } from '@/stellar/features/connect-wallet/address'
import { readContract } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import type { PoolParams, PoolQuery } from '@/stellar/queries/query-types'
import { poolValidationSuite } from '@/stellar/queries/validation/pool.validation'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { decimal, fromWei } from '@ui/lib/decimal'

type PoolInfo = {
  coin_count: number
  coins: StellarContract[]
  coin_decimals: number[]
  factory: StellarContract
  rates: bigint[]
  min_locked_liquidity: bigint
  scales: { amplification_scale: bigint; fee_denominator: bigint; precision: bigint }
}

export const { useQuery: usePoolInfo } = queryFactory({
  queryKey: ({ network, pool }: PoolParams) => ({ name: 'pool_info', network, pool, version: 2 }) as const,
  queryFn: async ({ network, pool }: PoolQuery) => {
    const { scales, ...info } = await readContract<PoolInfo>(network, pool, 'pool_info')
    return {
      ...info,
      min_locked_liquidity: fromWei(info.min_locked_liquidity, LP_TOKEN_DECIMALS),
      scales: {
        amplification_scale: decimal(scales.amplification_scale)!,
        fee_denominator: decimal(scales.fee_denominator)!,
        precision: decimal(scales.precision)!,
      },
    }
  },
  category: 'dex.poolParams',
  validationSuite: poolValidationSuite,
})
