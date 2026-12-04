import type { ContractMethod } from 'ethers'
import { getPool } from '@/dex/pool.utils'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { PoolParams, PoolQuery } from '@evm-ui/queries/query-types'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { poolValidationGroup } from '@evm-ui/queries/validation/pool-validation'
import { fromWei } from '@ui/lib/decimal'
import { createValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: usePoolFutureAGammaTime, invalidate: invalidatePoolFutureAGammaTime } = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress }: PoolParams) =>
    ({ name: 'pool.future_A_gamma_time', chainId, poolAddress }) as const,
  queryFn: async ({ poolAddress }: PoolQuery) => {
    const { address, curve } = getPool(poolAddress)
    return fromWei(
      await curve.contracts[address].contract
        .getFunction<ContractMethod<unknown[], bigint>>('future_A_gamma_time')
        .staticCall(curve.constantOptions),
      0,
    )
  },
  validationSuite: createValidationSuite((params: PoolParams) => {
    poolValidationGroup(params)
    curveApiValidationGroup(params, { requireRpc: true })
  }),
  category: 'dex.pool',
})
