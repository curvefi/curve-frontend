import type { ChainId } from '@/dao/types/dao.types'
import type { UserChainQuery } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import type { AllowUndefined } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type IncreaseLockFormValues = { lockedAmount: Decimal | undefined }

export type IncreaseLockComputed = { maxLockedAmount: Decimal }

export type IncreaseLockForm = IncreaseLockFormValues & AllowUndefined<IncreaseLockComputed>

export type IncreaseLockQuery = UserChainQuery<ChainId> & { lockedAmount: Decimal }

export type IncreaseLockParams = FieldsOf<IncreaseLockQuery>

export type IncreaseLockMutation = Pick<IncreaseLockQuery, 'lockedAmount'>
