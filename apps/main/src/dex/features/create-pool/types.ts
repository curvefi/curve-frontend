import type { CreatePoolParams } from '@/dex/queries/create-pool/types'
import type { Address } from '@primitives/address.utils'
import type { CreatePoolInputs } from '@ui/features/create-pool/types'

export type CreatePoolContext = { chainId: number; userAddress: Address | undefined }

/** The mutation supplies the connected wallet and network before running factory validation. */
export type DeploymentParams = Omit<CreatePoolParams, keyof CreatePoolContext>

export type CreatePoolMutation = DeploymentParams & { values: CreatePoolInputs }
export type CreatedPool = { pool: Address; values: CreatePoolInputs; userAddress: Address }
