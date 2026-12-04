import type { EmptyStateCardProps } from '@ui/components/EmptyStateCard'
import { t } from '@ui/lib/i18n'

const COMPACT_CARD = { size: 'sm', direction: 'horizontal' } as const
const NO_ACTIVE_POSITIONS = { ...COMPACT_CARD, title: t`No active positions` }

export const EMPTY_POOL_POSITION_CARD = {
  ...NO_ACTIVE_POSITIONS,
  description: t`Provide liquidity to a pool to see your positions here.`,
}

export const EMPTY_MARKET_POSITION_CARD = {
  ...NO_ACTIVE_POSITIONS,
  description: t`Borrow with LLAMMA to stay exposed and lend assets to earn yield.`,
}

export const UNAVAILABLE_MARKET_POSITION_CARD = { ...COMPACT_CARD, title: t`Position unavailable` }

export const DISCONNECTED_POSITION_CARD = {
  ...COMPACT_CARD,
  title: t`Disconnected`,
  description: t`Please connect your wallet to view your positions.`,
  button: { type: 'connect-wallet' },
  testId: 'no-position-disconnected',
} satisfies EmptyStateCardProps
