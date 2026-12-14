import type { StellarContract } from '@/stellar/features/connect-wallet/address'
import type { PoolQuery, UserParams, UserQuery } from '@/stellar/queries/query-types'
import type { QuoteQuery } from '@/stellar/queries/validation/liquidity.validation'
import type { Decimal } from '@primitives/decimal.utils'
import type { PoolDepositForm } from '@ui/features/pool-forms/pool-form.utils'
import type { DeepPartial } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type DepositFormContext = PoolQuery & UserParams

export type DepositFormQuery = DepositFormContext &
  PoolDepositForm & { maxAmounts: (Decimal | undefined)[] | undefined; tokenCount: number | undefined }

export type DepositMutation = {
  amounts: (Decimal | undefined)[]
  maxAmounts: (Decimal | undefined)[]
  decimals: number[]
  slippage: Decimal
  isSeed: boolean | undefined
  seedOnly?: boolean // when given, validates that `isSeed` above is true
}

export type DepositQuery = QuoteQuery & UserQuery & DepositMutation & { expectedLp: Decimal }
export type DepositParams = FieldsOf<DeepPartial<DepositQuery>>
export type DepositMutationContext = Pick<DepositQuery, 'network' | 'pool' | 'account' | 'expectedLp'> & {
  tokens: StellarContract[]
}
export type DepositMutationParams = FieldsOf<DeepPartial<DepositMutationContext & DepositMutation>>
export type DepositMutationOptions = FieldsOf<DeepPartial<DepositMutationContext>> & { onReset?: () => void }
