import type { PoolQuery, UserQuery } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import type { FieldsOf } from '@ui/lib/validation/types'

export type DepositMutation = { amounts: Decimal[]; decimals: number[]; isWrapped: boolean; slippage: Decimal }

export type DepositQuery = PoolQuery & DepositMutation

export type UserDepositQuery = DepositQuery & UserQuery

export type DepositParams = FieldsOf<DepositQuery>
export type UserDepositParams = FieldsOf<UserDepositQuery>
