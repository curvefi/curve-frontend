import { readContract } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import type { PoolParams, PoolQuery } from '@/stellar/queries/query-types'
import { poolValidationSuite } from '@/stellar/queries/validation/pool.validation'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { mapQuery } from '@ui/features/queries/util'
import { decimalEqual, fromWei } from '@ui/lib/decimal'

export const {
  useQuery: usePoolSupply,
  fetchQuery: fetchPoolSupply,
  invalidate: invalidatePoolSupply,
} = queryFactory({
  queryKey: ({ network, pool }: PoolParams) => ({ name: 'total_supply', network, pool }) as const,
  queryFn: async ({ network, pool }: PoolQuery) =>
    fromWei(await readContract<bigint>(network, pool, 'total_supply'), LP_TOKEN_DECIMALS),
  category: 'dex.pool',
  validationSuite: poolValidationSuite,
})

/** For stableswap pools, defining whether the pool needs seeding is simple */
export const usePoolIsSeed = (params: PoolParams) =>
  mapQuery(usePoolSupply(params), supply => decimalEqual(supply, '0'))
