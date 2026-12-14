import { test } from 'vest'
import { readContract } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import type { PoolQuery } from '@/stellar/queries/query-types'
import { validatePool } from '@/stellar/queries/validation/pool.validation'
import { queryFactory } from '@ui/features/queries/factory'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'

export type PoolPriceQuery = PoolQuery & { method: 'get_p' | 'price_oracle'; index: number }
type PoolPriceParams = FieldsOf<PoolPriceQuery>

/** Index 0 prices coin 1 against coin 0, in pool_info.scales.precision units. */
export const { getQueryOptions: getPoolPriceQueryOptions, invalidate: invalidatePoolPrice } = queryFactory({
  queryKey: ({ network, pool, method, index }: PoolPriceParams) =>
    ({ name: 'pool-price', network, pool, method, index }) as const,
  queryFn: ({ network, pool, method, index }: PoolPriceQuery) => readContract<bigint>(network, pool, method, [index]),
  category: 'dex.pool',
  validationSuite: createValidationSuite((params: PoolPriceParams) => {
    validatePool(params)
    test('method', 'Select a pool price method', () => {
      enforce(params.method).inside(['get_p', 'price_oracle'])
    })
    test('index', 'Select a pool price index', () => {
      enforce(params.index).isNumber().condition(Number.isInteger).gte(0)
    })
  }),
})
