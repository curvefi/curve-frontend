import type { CreatePoolParams } from '@/dex/queries/create-pool/types'
import type { Address } from '@primitives/address.utils'

export type CreatePoolContext = { chainId: number; userAddress: Address | undefined }

/** The mutation supplies the connected wallet and network before running factory validation. */
export type DeploymentParams = Omit<CreatePoolParams, keyof CreatePoolContext>
