import type { PoolQuery, UserQuery } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import type { SlippageParams } from '@ui/features/forms/slippage/slippage.utils'
import type { SwapFormValues, SwapMutation as PoolSwapMutation } from '@ui/features/pool-forms/swap/swap-form.utils'
import type { DeepPartial } from '@ui/features/queries/util'
import type { FieldsOf } from '@ui/lib/validation/types'

export type SwapQuery = PoolQuery &
  SlippageParams &
  Pick<SwapFormValues, 'fromIndex' | 'toIndex' | 'isWrapped'> & { inputAmount: Decimal; decimals: number[] }
export type SwapParams = FieldsOf<DeepPartial<SwapQuery>>
export type UserSwapParams = SwapParams & FieldsOf<UserQuery>

export type SwapQuoteQuery = Omit<SwapQuery, 'slippage'> &
  Pick<SwapFormValues, 'editedSide' | 'outputAmount' | 'maxOutput'>
export type SwapQuoteParams = FieldsOf<DeepPartial<SwapQuoteQuery>>

export type SwapMutation = SwapFormValues & PoolSwapMutation
