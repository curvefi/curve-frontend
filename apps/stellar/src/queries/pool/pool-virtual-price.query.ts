import { readContract } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import type { PoolParams, PoolQuery } from '@/stellar/queries/query-types'
import { poolValidationSuite } from '@/stellar/queries/validation/pool.validation'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { fromWei } from '@ui/lib/decimal'

/** The current value of one LP token, normalized to the pool LP-token precision. */
export const { useQuery: usePoolVirtualPrice, invalidate: invalidatePoolVirtualPrice } = queryFactory({
  queryKey: ({ network, pool }: PoolParams) => ({ name: 'get_virtual_price', network, pool }) as const,
  queryFn: async ({ network, pool }: PoolQuery) =>
    fromWei(await readContract<bigint>({ network, contractId: pool, method: 'get_virtual_price' }), LP_TOKEN_DECIMALS),
  category: 'dex.pool',
  validationSuite: poolValidationSuite,
})
