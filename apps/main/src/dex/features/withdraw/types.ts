import type { PoolQuery, UserQuery } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import type { SlippageParams } from '@ui/features/forms/slippage/slippage.utils'
import type { OneCoinWithdrawQuoteQuery } from '@ui/features/pool-forms/withdraw/one-coin-withdraw-quote'
import type { WithdrawMode } from '@ui/features/pool-forms/withdraw/withdraw-form.utils'
import type { DeepPartial } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type WithdrawMutation = { amounts: Decimal[]; decimals: number[]; isWrapped: boolean; maxLpAmount: Decimal } & (
  | { mode: 'balanced'; lpAmount: Decimal }
  | { mode: 'unbalanced' }
  | { mode: 'one-coin'; lpAmount: Decimal; tokenIndex: number }
)

export type WithdrawQuery = PoolQuery & WithdrawMutation & SlippageParams
export type UserWithdrawQuery = WithdrawQuery & UserQuery
export type WithdrawParams = FieldsOf<DeepPartial<WithdrawQuery>>
export type UserWithdrawParams = FieldsOf<DeepPartial<UserWithdrawQuery>>
export type WithdrawQuoteParams = UserWithdrawParams &
  PoolQuery & { mode: WithdrawMode; slippage: Decimal; isWrapped: boolean }

type WithdrawLpQuery = PoolQuery & { isWrapped: boolean; lpAmount: Decimal }
export type WithdrawLpParams = FieldsOf<WithdrawLpQuery>
export type WithdrawMaxQuery = WithdrawLpQuery & { index: number }
export type WithdrawMaxParams = FieldsOf<WithdrawMaxQuery>

export type WithdrawOneCoinQuery = PoolQuery & OneCoinWithdrawQuoteQuery & { isWrapped: boolean }
export type WithdrawOneCoinParams = FieldsOf<DeepPartial<WithdrawOneCoinQuery>>
