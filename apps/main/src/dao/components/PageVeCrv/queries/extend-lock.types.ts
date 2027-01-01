import type { ChainId } from '@/dao/types/dao.types'
import type { UserChainQuery } from '@evm-ui/queries/query-types'
import type { CalendarDate } from '@internationalized/date'
import type { AllowUndefined } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type ExtendLockFormValues = { utcDate: CalendarDate | null; days: number }

export type ExtendLockComputed = { minUnlockDate: CalendarDate; maxUnlockDate: CalendarDate }

export type ExtendLockForm = ExtendLockFormValues & AllowUndefined<ExtendLockComputed>

export type ExtendLockQuery = UserChainQuery<ChainId> & { days: number }

export type ExtendLockParams = FieldsOf<ExtendLockQuery>

export type ExtendLockMutation = ExtendLockFormValues
