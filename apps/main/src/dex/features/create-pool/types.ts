import type { CreatePoolParams } from '@/dex/queries/create-pool/types'
import type { Address } from '@primitives/address.utils'
import type { CreatePoolFormValues as SharedCreatePoolFormValues } from '@ui/features/create-pool/types'

export type CreatePoolFormValues = SharedCreatePoolFormValues &
  Omit<CreatePoolParams, 'chainId' | 'userAddress' | keyof SharedCreatePoolFormValues | 'coins'>

export type CreatePoolMutation = CreatePoolFormValues & { coins: (Address | undefined)[]; values: CreatePoolFormValues }
