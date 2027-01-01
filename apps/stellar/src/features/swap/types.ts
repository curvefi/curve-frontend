import type { StellarContract } from '@/stellar/features/connect-wallet/address'
import type { PoolFormContext, PoolQuery, UserParams, UserQuery } from '@/stellar/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import type { SlippageParams } from '@ui/features/forms/slippage/slippage.utils'
import type { SwapFormValues, SwapMutation } from '@ui/features/pool-forms/swap/swap-form.utils'
import type { DeepPartial } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

type CompleteSwapForm = Omit<SwapFormValues, 'expectedOutput'> & UserParams
export type SwapFormQuery = PoolQuery & CompleteSwapForm

export type SwapQuoteQuery = PoolQuery &
  Pick<SwapMutation, 'fromIndex' | 'toIndex' | 'decimals' | 'inputAmount'> &
  Pick<SwapFormValues, 'maxOutput' | 'editedSide'> & { outputAmount: Decimal }
export type SwapQuoteParams = FieldsOf<DeepPartial<SwapQuoteQuery>>

export type SwapQuery = PoolQuery & UserQuery & SwapMutation & SlippageParams
export type SwapParams = FieldsOf<DeepPartial<SwapQuery>>

export type SwapMutationOptions = {
  context: PoolFormContext
  tokens: StellarContract[] | undefined
  onReset: () => void
}
