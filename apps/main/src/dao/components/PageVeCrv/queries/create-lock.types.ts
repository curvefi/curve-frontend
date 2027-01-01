import type { ChainId } from '@/dao/types/dao.types'
import type { UserChainQuery } from '@evm-ui/queries/query-types'
import type { CalendarDate } from '@internationalized/date'
import type { Decimal } from '@primitives/decimal.utils'
import type { AllowUndefined } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type CreateLockFormValues = {
  lockedAmount: Decimal | undefined
  /** A date-only value: the picker has day granularity and lock expiry is calculated separately by Curve. */
  utcDate: CalendarDate | null
  days: number
}

export type CreateLockComputed = { maxLockedAmount: Decimal }

export type CreateLockForm = CreateLockFormValues & AllowUndefined<CreateLockComputed>

export type CreateLockQuery = UserChainQuery<ChainId> & { lockedAmount: Decimal; days: number }

export type CreateLockParams = FieldsOf<CreateLockQuery>

export type CreateLockMutation = Pick<CreateLockQuery, 'lockedAmount' | 'days'> & { utcDate: CalendarDate }
