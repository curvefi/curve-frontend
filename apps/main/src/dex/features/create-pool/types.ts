import type { CreatePoolQuery } from '@/dex/queries/create-pool/types'
import type { CreatePoolFormValues as SharedCreatePoolFormValues } from '@ui/features/create-pool/types'

export type CreatePoolFormValues = SharedCreatePoolFormValues &
  Partial<Omit<CreatePoolQuery, 'chainId' | 'userAddress' | keyof SharedCreatePoolFormValues | 'coins'>>

export type CreatePoolMutation = Omit<CreatePoolQuery, 'chainId' | 'userAddress'> & { values: CreatePoolFormValues }
