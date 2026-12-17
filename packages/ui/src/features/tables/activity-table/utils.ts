import type { Timestamp } from '@curvefi/prices-api/timestamp'
import type { Address } from '@primitives/address.utils'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { maybe, notFalsy, type Nullish } from '@primitives/objects.utils'
import { t } from '@ui/lib/i18n'
import { REFRESH_INTERVAL } from '@ui/lib/time'
import type { ActivityTokenDelta } from './types'

const PROCESSING_TIMEOUT_MS = REFRESH_INTERVAL['1h']

export const getTransactionActions = (txUrl: string) =>
  [{ id: 'view-transaction', label: t`View Transaction`, href: txUrl, size: 'extraSmall', color: 'ghost' }] as const

export type ActivityUsdValueProps = { amount: number | Nullish; amountUsd: number | Nullish; timestamp: Timestamp }

/** Historical USD prices can arrive after activity amounts. Show Processing for up to one hour. */
export const formatActivityUsdValue = (
  { amount, amountUsd, timestamp }: ActivityUsdValueProps,
  currentDate: Date,
  format: 'usd.amount' | 'usd.notional' = 'usd.notional',
) =>
  amountUsd == null
    ? amount && currentDate.getTime() < timestamp + PROCESSING_TIMEOUT_MS
      ? t`Processing`
      : UNAVAILABLE_NOTATION
    : formatNumber(amountUsd, format)

export const getChangeColor = (amount: number, positive: 'success' | 'error', negative: 'success' | 'error') =>
  amount > 0 ? positive : amount < 0 ? negative : 'textPrimary'

type SwapDelta = Omit<ActivityTokenDelta, 'label' | 'amount'> & { amount: number | null }

export const getSwapDeltas = (sold: SwapDelta, bought: SwapDelta): ActivityTokenDelta[] =>
  notFalsy(
    maybe(sold.amount, amount => ({ ...sold, amount: -amount, label: t`Sold` })),
    maybe(bought.amount, amount => ({ ...bought, amount, label: t`Bought` })),
  )

/** Give each delta row a specific key in case the query updates with new data so rerendering works correctly. */
export const getActivityDeltaKey = (label: string, address: Address | undefined, index: number) =>
  JSON.stringify([label, address, index])
