import { readContract } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import type { PoolDecimalsParams, PoolDecimalsQuery } from '@/stellar/queries/query-types'
import { poolDecimalsValidationSuite } from '@/stellar/queries/validation/pool.validation'
import { zip } from '@primitives/array.utils'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { decimal, fromWei } from '@ui/lib/decimal'

type PoolSnapshot = {
  active_balances: bigint[]
  admin_balances: bigint[]
  lp_supply: bigint
  current_scaled_amplification: bigint
  amplification_ramp: {
    initial_scaled_amplification: bigint
    target_scaled_amplification: bigint
    ramp_start_time: bigint
    ramp_end_time: bigint
  }
  fee: bigint
  admin_fee: bigint
  offpeg_fee_multiplier: bigint
  ma_exp_time: bigint
  d_ma_time: bigint
  price_time: bigint
  d_time: bigint
}

export const { useQuery: usePoolSnapshot, invalidate: invalidatePoolSnapshot } = queryFactory({
  queryKey: ({ network, pool, decimals }: PoolDecimalsParams) =>
    ({ name: 'pool_snapshot', network, pool, decimals, version: 3 }) as const,
  queryFn: async ({ network, pool, decimals }: PoolDecimalsQuery) => {
    const snapshot = await readContract<PoolSnapshot>(network, pool, 'pool_snapshot')
    const { initial_scaled_amplification, target_scaled_amplification, ramp_start_time, ramp_end_time } =
      snapshot.amplification_ramp
    return {
      active_balances: zip(snapshot.active_balances, decimals).map(([balance, precision]) =>
        fromWei(balance, precision),
      ),
      lp_supply: fromWei(snapshot.lp_supply, LP_TOKEN_DECIMALS),
      // A and fees remain in contract units until combined with pool_info scales.
      A: decimal(snapshot.current_scaled_amplification)!,
      initial_A: decimal(initial_scaled_amplification)!,
      future_A: decimal(target_scaled_amplification)!,
      initial_A_time: Number(ramp_start_time) * 1000,
      future_A_time: Number(ramp_end_time) * 1000,
      isRampUp: target_scaled_amplification > initial_scaled_amplification,
      offpegFeeMultiplier: Number(snapshot.offpeg_fee_multiplier),
      ammFee: decimal(snapshot.fee)!,
      daoFee: decimal(snapshot.admin_fee)!,
    }
  },
  category: 'dex.pool',
  validationSuite: poolDecimalsValidationSuite,
})
