import { requireLib } from '@evm-ui/features/connect-wallet'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { PoolParams, PoolQuery } from '@evm-ui/queries/query-types'
import { decimal } from '@ui/lib/decimal'
import { poolLiquidityValidationSuite } from './pool-liquidity.validation'

export const { useQuery: usePoolInvariant, invalidate: invalidatePoolInvariant } = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress }: PoolParams) => ({ name: 'pool.invariant', chainId, poolAddress }) as const,
  queryFn: async ({ poolAddress }: PoolQuery) => {
    const { address, curve, isCrypto } = requireLib('curveApi').getPool(poolAddress)
    const { contract } = curve.contracts[address] // CurveJS does not expose D through its public API.
    const d = isCrypto ? ((await contract.D?.(curve.constantOptions)) as bigint) : null // Pools without D() use the computed invariant.
    return decimal(d) ?? null
  },
  validationSuite: poolLiquidityValidationSuite,
  category: 'dex.pool',
})
