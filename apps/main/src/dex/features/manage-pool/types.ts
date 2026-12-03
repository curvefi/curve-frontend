import type { Address } from 'viem'
import type { Chain } from '@curvefi/prices-api'
import type { Decimal } from '@primitives/decimal.utils'
import type { AllowUndefined } from '@ui/features/queries/util'

export type Tokens = Record<'tokenA' | 'tokenB', { address: Address; symbol: string; decimals: number }>

export type RefuelFormValues = { tokenAAmount: Decimal | undefined; tokenBAmount: Decimal | undefined }

export type RefuelFormContext = { chainId: number; blockchainId: Chain; poolAddress: Address; userAddress?: Address }

export type RefuelCalculatedValues = {
  tokenADecimals: number
  tokenBDecimals: number
  maxTokenAAmount: Decimal
  maxTokenBAmount: Decimal
}

export type RefuelForm = RefuelFormValues & AllowUndefined<RefuelCalculatedValues>
