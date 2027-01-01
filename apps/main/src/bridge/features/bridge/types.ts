import type { ChainQuery, UserQuery } from '@evm-ui/queries/query-types'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import type { AllowUndefined } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

type CompleteBridgeFormValues = { amount: Decimal }
export type BridgeFormValues = AllowUndefined<CompleteBridgeFormValues>
export type BridgeQuery = ChainQuery & UserQuery & CompleteBridgeFormValues
export type BridgeParams = FieldsOf<BridgeQuery>

export type BridgeFormContext = ChainQuery & UserQuery<Address | undefined>
export type BridgeCalculatedValues = { min: number; max: number; walletBalance: Decimal }
export type BridgeMutation = CompleteBridgeFormValues & BridgeCalculatedValues
export type BridgeForm = AllowUndefined<BridgeMutation>
