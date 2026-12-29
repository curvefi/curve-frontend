import type { DepositContext } from '@/dex/features/deposit/types'
import type { CreatePoolParams } from '@/dex/queries/create-pool/types'

export type CreatePoolContext = DepositContext

/** The mutation supplies the connected wallet and network before running factory validation. */
export type DeploymentParams = Omit<CreatePoolParams, keyof CreatePoolContext>
