import type { Chain } from '@curvefi/prices-api'
import type { Endpoint } from '@curvefi/prices-api/llamma'
import type { Address } from '@primitives/address.utils'
import type { IconToken } from '@ui/components/TokenIcon'

export type MarketBorrowActivityProps = {
  chainId: number
  blockchainId: Chain
  collateralToken: IconToken | undefined
  borrowToken: IconToken | undefined
  ammAddress: Address | undefined
  endpoint: Endpoint
}

export type MarketSupplyActivityProps = {
  chainId: number
  blockchainId: Chain
  borrowToken: IconToken | undefined
  vaultToken: IconToken | undefined
}
