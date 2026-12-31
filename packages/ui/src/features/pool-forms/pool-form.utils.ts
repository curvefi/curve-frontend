import type { Decimal } from '@primitives/decimal.utils'
import { type Nullish, maybe, range } from '@primitives/objects.utils'
import { combineQueryState } from '@ui/features/queries/combine'
import type { Query } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export const LP_TOKEN_DECIMALS = 18

export type PoolAmountField = `amount_${number}`
export type PoolMaxAmountField = `maxAmount_${number}`
export type PoolTokenField = PoolAmountField | PoolMaxAmountField

/**
 * Keep per-token form fields flat: we do not want to extend useForm to support nested values and errors before migrating
 * to TanStack Form. Convert to arrays only at validation, quote, and submission boundaries, using the pool's token order.
 */
export type PoolTokenValues = Record<PoolAmountField, Decimal | undefined>
export type PoolTokenComputed = Record<PoolMaxAmountField, Decimal | undefined>

export type PoolDepositValues = {
  amounts: (Decimal | undefined)[] | undefined
  isBalanced: boolean
  isWrapped: boolean
  tokenIndex: number
}
export type PoolDepositQuote = {
  decimals: number[] | undefined
  expectedLp: Decimal | undefined
  isSeed: boolean | undefined
}

export type PoolDepositComputed = PoolDepositQuote & { maxAmounts: (Decimal | undefined)[] | undefined }
export type PoolDepositForm = PoolDepositValues & PoolDepositComputed

export const poolAmountField = (index: number): PoolAmountField => `amount_${index}`

export const poolMaxAmountField = (index: number): PoolMaxAmountField => `maxAmount_${index}`

const poolTokenFields = (index: number) => [poolAmountField(index), poolMaxAmountField(index)] as const
export const allTokenFields = <T extends number | Nullish>(count: T) =>
  maybe(count, c => range(c).flatMap(index => poolTokenFields(index)))

/** Keep contract amounts in pool token order, regardless of form field insertion order. */
export const getPoolAmounts = <Count extends number | Nullish>(values: FieldsOf<PoolTokenValues>, tokenCount: Count) =>
  maybe(tokenCount, count => range(count).map(index => values[poolAmountField(index)] ?? '0'))

export const getPoolDefaultValues = (tokenCount: number): PoolTokenValues =>
  Object.fromEntries(range(tokenCount).map(index => [poolAmountField(index), undefined]))

export const getPoolMaxAmounts = (values: PoolTokenComputed, tokenCount: number | undefined) =>
  maybe(tokenCount, count => range(count).map(index => values[poolMaxAmountField(index)]))

export const getDepositAmounts = (amounts: PoolDepositValues['amounts']) => amounts?.map(amount => amount ?? '0')

/** Keep each available balance while the remaining token queries resolve. */
export const getDepositMaxAmounts = (balances: Query<Decimal>[] | undefined) => ({
  data: balances?.map(balance => balance.data),
  ...combineQueryState(...(balances ?? [])),
})

export const wrappedMethod = (isWrapped: boolean) => (({ true: 'Wrapped', false: '' }) as const)[`${isWrapped}`]

export const depositMethod = (isWrapped: boolean) => `deposit${wrappedMethod(isWrapped)}` as const
