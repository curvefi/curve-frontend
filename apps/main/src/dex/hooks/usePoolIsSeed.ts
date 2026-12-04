import { useBlock } from 'wagmi'
import { usePoolInvariant } from '@/dex/features/liquidity-density/queries/pool-invariant.query'
import { usePoolFutureAGammaTime } from '@/dex/queries/pool-future-a-gamma-time.query'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import { usePool } from '@/dex/queries/pool.query'
import type { PoolParams } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe } from '@primitives/objects.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { QUERY_CATEGORIES } from '@ui/features/queries/query-categories'
import { mapQuery } from '@ui/features/queries/util'
import { decimalEqual, decimalGreaterThan, fromWei } from '@ui/lib/decimal'

/**
 * Detects whether the deposit form must require an initial deposit of every pool coin.
 * StableSwap uses zero LP supply; crypto uses zero pre-deposit D, which can differ from stored D during ramps.
 * Ramps recompute a positive D or revert: legacy while rampEnd > 0, NG while rampEnd > block.timestamp.
 * Queries read latest state and are enabled only when needed.
 */
export const usePoolIsSeed = (params: PoolParams) => {
  const pool = usePool(params)
  const { isCrypto, isNg } = pool.data ?? {}

  // Wait for the pool type, then fetch supply for StableSwap or D for crypto.
  const parameters = usePoolParameters(params, isCrypto === false)
  const invariant = usePoolInvariant(params, isCrypto === true)
  const isZeroInvariant = invariant.data != null && !invariant.error && decimalEqual(invariant.data, '0')

  // Nonzero D already rules out seeding; only zero D needs the ramp check.
  const rampEnd = usePoolFutureAGammaTime(params, isCrypto === true && isZeroInvariant)

  // NG retains completed ramp timestamps, so a nonzero end must be compared with current chain time.
  const needsBlock = isCrypto === true && isZeroInvariant && isNg === true && !!Number(rampEnd.data)
  const block = useBlock({
    chainId: params.chainId ?? undefined,
    query: { ...QUERY_CATEGORIES['dex.pool'], enabled: needsBlock },
  })

  if (!isCrypto) return mapQuery(parameters, p => decimalEqual(p.lpTokenSupply as Decimal, '0'))

  // Missing D remains unknown; nonzero D means an initial deposit is not required.
  if (!isZeroInvariant) return mapQuery(invariant, i => maybe(i, () => false))

  // D is zero: NG allows no ramp or an expired ramp; legacy requires a zero ramp flag.
  return needsBlock
    ? combineQueries([rampEnd, block], (end, block) => !decimalGreaterThan(end, fromWei(block.timestamp, 0)))
    : mapQuery(rampEnd, end => decimalEqual(end, '0'))
}
