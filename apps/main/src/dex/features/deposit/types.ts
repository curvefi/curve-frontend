import type { PoolFormContext } from '@/dex/mutations/usePoolMutation'
import type { PoolQuery, UserQuery } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import type { SlippageParams } from '@ui/features/forms/slippage/slippage.utils'
import type { AllowUndefined } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type DepositQuery = PoolQuery & SlippageParams & { amounts: Decimal[]; decimals: number[]; isWrapped: boolean }

type UserDepositQuery = DepositQuery & UserQuery

export type DepositParams = FieldsOf<DepositQuery>
export type DepositContext = AllowUndefined<PoolFormContext, 'poolAddress'>
export type DepositMutation = AllowUndefined<Pick<DepositQuery, 'amounts' | 'decimals' | 'isWrapped'>, 'decimals'>
export type UserDepositParams = FieldsOf<UserDepositQuery>
