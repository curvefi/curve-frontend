import { toValue } from '@ui/features/queries/util'
import type { IconToken } from './TokenIcon'

/** The coins' symbols for an LP token, e.g. reUSD/sfrxUSD, otherwise the token's symbol */
export const getTokenTooltip = ({ symbol, lpCoins }: IconToken) => {
  const coins = lpCoins && toValue(lpCoins)
  return coins?.length ? coins.map(coin => coin.symbol).join('/') : symbol
}

const MAX_TOKEN_ICONS = 4

/**
 * Layouts of a `TokenIcons` group, past four tokens:
 * - `grid`: three tokens and a counter in the last slot.
 * - `stack`: an `IconStack` of all the tokens.
 * - `pill`: fills its parent and shows only the top row, leaving the bottom for a counter that the parent draws.
 */
export const TOKEN_ICONS_VARIANTS = {
  grid: { shownWithCounter: MAX_TOKEN_ICONS - 1, fill: false },
  stack: { shownWithCounter: MAX_TOKEN_ICONS - 1, fill: false },
  pill: { shownWithCounter: 2, fill: true },
} as const

export type TokenIconsVariant = keyof typeof TOKEN_ICONS_VARIANTS

/** How many tokens the counter shows, 0 when they all fit. */
export const getHiddenTokenCount = (tokenCount: number, variant: TokenIconsVariant) =>
  tokenCount > MAX_TOKEN_ICONS ? tokenCount - TOKEN_ICONS_VARIANTS[variant].shownWithCounter : 0
