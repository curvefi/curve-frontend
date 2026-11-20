import type { Chain } from '@curvefi/prices-api'
import type { Timestamp } from '@curvefi/prices-api/timestamp'
import type { Token } from '@primitives/address.utils'
import type { Nullish } from '@primitives/objects.utils'
import type { IconToken } from '@ui/components/TokenIcon'

/** A single token delta of an activity event, used to render one row per token */
export type ActivityTokenDelta = {
  label: string
  token: IconToken | undefined
  /** Signed change in the wallet balance or position. */
  amount: number
  /** Override the expanded panel's default amount color. */
  amountColor?: 'success' | 'error'
  /** Omit when the source has no USD pricing. Use null when a historical price is missing. */
  amountUsd?: number | null
}

export type ActivityRow = {
  chainId: number
  blockchainId: Chain
  txHash: string | null
  timestamp: Timestamp
  address: Token['address']
  action: { label: string; color?: 'success' | 'error' }
  /** Use undefined when the row has no USD summary, or null when its historical price is missing. */
  valueUsd: number | Nullish
  deltas: ActivityTokenDelta[]
  /** Number of required deltas before breakdown presentation kicks in. In some cases, like swaps, having a breakdown at 2 tokens doesn't offer much value, as all swap info can be seen from the 'amounts' column. */
  breakdownCutoff?: number
}
