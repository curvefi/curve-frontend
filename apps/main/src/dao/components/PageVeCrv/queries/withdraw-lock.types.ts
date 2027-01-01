import type { LockedAmountAndUnlockTime } from '@/dao/entities/locker-vecrv-info'
import type { ChainId } from '@/dao/types/dao.types'
import type { UserChainQuery } from '@evm-ui/queries/query-types'
import type { AllowUndefined } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type WithdrawLockComputed = LockedAmountAndUnlockTime

export type WithdrawLockQuery = UserChainQuery<ChainId> & WithdrawLockComputed & { currentDate: Date }

export type WithdrawLockParams = FieldsOf<WithdrawLockQuery>

export type WithdrawLockMutation = AllowUndefined<WithdrawLockComputed>
