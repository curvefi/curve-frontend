import type { Chain } from '@curvefi/prices-api'
import type { Endpoint, LlammaEvent, LlammaTrade } from '@curvefi/prices-api/llamma'
import type { Address } from '@primitives/address.utils'
import type { IconToken } from '@ui/components/TokenIcon'

export type MarketActivityProps = {
  chainId: number
  blockchainId: Chain
  collateralToken: IconToken | undefined
  borrowToken: IconToken | undefined
  ammAddress: Address | undefined
  endpoint: Endpoint
}

export type MarketTradeRow = Omit<LlammaTrade, 'tokenBought' | 'tokenSold'> & {
  chainId: number
  blockchainId: Chain
  tokenBought: IconToken
  tokenSold: IconToken
}
export type MarketEventRow = LlammaEvent & {
  chainId: number
  blockchainId: Chain
  collateralToken: IconToken | undefined
  borrowToken: IconToken | undefined
}
