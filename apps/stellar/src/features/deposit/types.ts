import type { StellarContract } from '@/stellar/features/connect-wallet/address'
import type { PoolQuery, UserParams, UserQuery } from '@/stellar/queries/query-types'
import type { QuoteQuery } from '@/stellar/queries/validation/liquidity.validation'
import type { Decimal } from '@primitives/decimal.utils'
import type { PoolDepositComputed, PoolDepositValues } from '@ui/features/pool-forms/pool-form.utils'
import type { DeepPartial } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type DepositFormValues = PoolDepositValues
export type DepositCalculatedValues = PoolDepositComputed & { supply: Decimal | undefined }
export type DepositForm = DepositFormValues & DepositCalculatedValues
export type DepositFormContext = PoolQuery & UserParams

export type DepositFormQuery = DepositFormContext &
  DepositForm & { maxAmounts: (Decimal | undefined)[] | undefined; tokenCount: number | undefined }

export type DepositMutation = {
  amounts: (Decimal | undefined)[]
  maxAmounts: (Decimal | undefined)[]
  decimals: number[]
  supply: Decimal
  slippage: Decimal
  isSeed: boolean | undefined
}

export type DepositQuery = QuoteQuery & UserQuery & DepositMutation & { expectedLp: Decimal }
export type DepositParams = FieldsOf<DeepPartial<DepositQuery>>
export type DepositMutationContext = Pick<DepositQuery, 'network' | 'pool' | 'account' | 'expectedLp'> & {
  tokens: StellarContract[]
}
export type DepositMutationParams = FieldsOf<DeepPartial<DepositMutationContext & DepositMutation>>
export type DepositMutationOptions = FieldsOf<DeepPartial<DepositMutationContext>> & { onReset?: () => void }
