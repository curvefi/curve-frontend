import type { Chain } from '@curvefi/prices-api'
import type { VaultEvent } from '@curvefi/prices-api/llamalend'
import type { IconToken } from '@ui/components/TokenIcon'

export type VaultActivityProps = {
  chainId: number
  blockchainId: Chain
  borrowToken: IconToken | undefined
  vaultToken: IconToken | undefined
}

export type VaultActivityRow = VaultEvent & VaultActivityProps
