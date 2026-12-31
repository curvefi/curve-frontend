import type { Decimal } from '@primitives/decimal.utils'
import type { AllowUndefined } from '@ui/features/queries/util'

export type StakingFormValues = { lpAmount: Decimal | undefined }
export type StakingComputed = { maxLpAmount: Decimal }
export type StakingForm = StakingFormValues & AllowUndefined<StakingComputed>
