import type { Timestamp } from '@curvefi/prices-api/timestamp'
import type { Address, Token } from '@primitives/address.utils'
import type { Nullish } from '@primitives/objects.utils'
import type { TableMeta } from '@tanstack/react-table'
import type { IconToken } from '@ui/components/TokenIcon'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'
import type { AddressDisplay } from '@ui/lib/address'

export type ActivityDisplay = AddressDisplay & {
  formatAddress: (address: string) => string
  scanTxPath: (chainId: number, txHash: string) => string | undefined
}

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
  blockchainId: string
  txHash: string | null
  timestamp: Timestamp
  address: Token['address']
  action: { label: string; color?: 'warning' | 'error'; warning?: string }
  /** Use undefined when the row has no USD summary, or null when its historical price is missing. */
  valueUsd: number | Nullish
  deltas: ActivityTokenDelta[]
}

export type ActivityTableMeta = TableMeta<CurveTableFeatures, ActivityRow> & {
  addressDisplay: ActivityDisplay
  userAddress?: Address
}
