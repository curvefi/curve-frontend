import { test } from 'vest'
import { readContract } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import type { PoolQuery } from '@/stellar/queries/query-types'
import { validateAmount } from '@/stellar/queries/validation/liquidity.validation'
import { validatePool, validateTokenDecimals } from '@/stellar/queries/validation/pool.validation'
import type { Decimal } from '@primitives/decimal.utils'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { fromWei, toWei, ZERO } from '@ui/lib/decimal'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'

type WithdrawMaxQuery = PoolQuery & { index: number; decimals: number; lpAmount: Decimal }
type WithdrawMaxParams = FieldsOf<WithdrawMaxQuery>

export const { useQuery: useWithdrawMaxAmount, invalidate: invalidateWithdrawMaxAmount } = queryFactory({
  queryKey: ({ network, pool, index, decimals, lpAmount }: WithdrawMaxParams) =>
    ({ name: 'calc_withdraw_one_coin', network, pool, index, decimals, lpAmount }) as const,
  queryFn: async ({ network, pool, index, decimals, lpAmount }: WithdrawMaxQuery) => {
    if (!+lpAmount) return ZERO // contract doesn't allow zero burn
    const burn = BigInt(toWei(lpAmount, LP_TOKEN_DECIMALS))
    return fromWei(
      await readContract<bigint>({ network, contractId: pool, method: 'calc_withdraw_one_coin', args: [burn, index] }),
      decimals,
    )
  },
  category: 'dex.deposit',
  validationSuite: createValidationSuite(({ network, pool, index, decimals, lpAmount }: WithdrawMaxQuery) => {
    validatePool({ network, pool })
    validateTokenDecimals({ decimals })
    validateAmount({ field: 'lpAmount', amount: lpAmount, required: true })
    test('index', 'Invalid pool token index', () => {
      enforce(index).isNumber().condition(Number.isInteger).gte(0).lt(8)
    })
  }),
})
