import type { Chain } from '@curvefi/prices-api'
import type { VaultEvent } from '@curvefi/prices-api/llamalend'
import type { Endpoint, LlammaEvent, LlammaTrade } from '@curvefi/prices-api/llamma'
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

export type MarketTradeRow = Omit<LlammaTrade, 'tokenBought' | 'tokenSold'> & {
  chainId: number
  blockchainId: Chain
  tokenBought: IconToken
  tokenSold: IconToken
}
export type MarketBorrowEventRow = LlammaEvent & {
  chainId: number
  blockchainId: Chain
  collateralToken: IconToken | undefined
  borrowToken: IconToken | undefined
}

export type MarketSupplyEventRow = VaultEvent & MarketSupplyActivityProps
