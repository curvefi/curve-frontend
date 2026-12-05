import type { Address } from '@primitives/address.utils'
import type { TokenInfoProps } from '@ui/components/TokenInfo'
import type { TooltipProps } from '@ui/components/Tooltip'
import type { QueryProp } from '@ui/features/queries/util'

export type YieldBreakdownRow = {
  source: TokenInfoProps
  address?: Address
  displayAddress?: string
  explorerUrl?: string
  price?: QueryProp<number | null>
  rate: number | null
  maxBoostRate?: number | null
  rateTooltip?: Pick<TooltipProps, 'title' | 'body' | 'clickable'>
}
