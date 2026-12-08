import { toValue } from '@ui/features/queries/util'
import type { IconToken } from './TokenIcon'
import type { TokenIconsOverflowMode } from './TokenIcons'

/** The coins' symbols for an LP token, e.g. reUSD/sfrxUSD, otherwise the token's symbol */
export const getTokenTooltip = ({ symbol, lpCoins }: IconToken) => {
  const coins = lpCoins && toValue(lpCoins)
  return coins?.length ? coins.map(coin => coin.symbol).join('/') : symbol
}

/** The most tokens a `TokenIcons` group shows. Past it, a counter shows how many are left out. */
const MAX_TOKEN_ICONS = 4

/**
 * How many tokens stay visible next to the counter:
 * - `counter`: the counter takes the last slot of the 2x2 grid.
 * - `stack`: shows every token, so only whether it overflows matters.
 * - `topRow`: the counter covers the bottom half of a market icon pill, so only the top row stays visible.
 */
const SHOWN_TOKENS_WITH_COUNTER = {
  counter: MAX_TOKEN_ICONS - 1,
  stack: MAX_TOKEN_ICONS - 1,
  topRow: 2,
} as const satisfies Record<TokenIconsOverflowMode, number>

/** How many tokens the counter shows, 0 when they all fit. */
export const getHiddenTokenCount = (tokenCount: number, overflowMode: TokenIconsOverflowMode) =>
  tokenCount > MAX_TOKEN_ICONS ? tokenCount - SHOWN_TOKENS_WITH_COUNTER[overflowMode] : 0
