import type { ChainId } from '@/dao/types/dao.types'
import type { EmptyParams, UserChainQuery } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import type { FieldsOf } from '@ui/lib/validation/types'

export type WithdrawLockFormValues = EmptyParams

export type WithdrawLockQuery = UserChainQuery<ChainId> & {
  lockedAmount: Decimal
  /** Unix timestamp in milliseconds. */
  unlockTime: number
  currentDate: Date
}

export type WithdrawLockParams = FieldsOf<WithdrawLockQuery>

export type WithdrawLockMutation = WithdrawLockFormValues
