import type { CreatePoolParams } from '@/dex/queries/create-pool/types'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import type { CreatePoolFormValues as SharedCreatePoolFormValues } from '@ui/features/create-pool/types'

export type CreatePoolFormValues = SharedCreatePoolFormValues &
  Omit<CreatePoolParams, 'chainId' | 'userAddress' | keyof SharedCreatePoolFormValues | 'coins' | 'initialPrices'>

export type CreatePoolMutation = CreatePoolFormValues & {
  coins: (Address | undefined)[]
  initialPrices: (Decimal | undefined)[]
}
