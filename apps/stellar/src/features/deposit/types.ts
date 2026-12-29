import type { StellarContract } from '@/stellar/features/connect-wallet/address'
import type { CreatePoolFormContext } from '@/stellar/features/create-pool/types'
import type { PoolFormContext, UserQuery } from '@/stellar/queries/query-types'
import type { QuoteQuery } from '@/stellar/queries/validation/liquidity.validation'
import type { Decimal } from '@primitives/decimal.utils'
import type { SlippageParams } from '@ui/features/forms/slippage/slippage.utils'
import type { PoolDepositForm } from '@ui/features/pool-forms/pool-form.utils'
import type { DeepPartial } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type DepositFormQuery = PoolFormContext &
  PoolDepositForm & { maxAmounts: (Decimal | undefined)[] | undefined; tokenCount: number | undefined }

export type DepositMutation = {
  amounts: (Decimal | undefined)[]
  maxAmounts: (Decimal | undefined)[]
  decimals: number[]
  isSeed: boolean | undefined
  seedOnly?: boolean // when given, validates that `isSeed` above is true
}

export type DepositQuery = QuoteQuery & UserQuery & DepositMutation & SlippageParams & { expectedLp: Decimal }
export type DepositParams = FieldsOf<DeepPartial<DepositQuery>>
export type DepositMutationContext = Pick<DepositQuery, 'network' | 'pool' | 'account' | 'decimals'> & {
  tokens: StellarContract[]
}
export type DepositMutationParams = FieldsOf<DeepPartial<DepositMutationContext & DepositQuery>>
export type DepositMutationOptions = {
  context: PoolFormContext | CreatePoolFormContext
  tokens: DepositMutationParams['tokens']
  onReset?: () => void
}
