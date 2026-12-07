import { toValue } from '@ui/features/queries/util'
import type { IconToken } from './TokenIcon'

/** The coins' symbols for an LP token, e.g. reUSD/sfrxUSD, otherwise the token's symbol */
export const getTokenTooltip = ({ symbol, lpCoins }: IconToken) => {
  const coins = lpCoins && toValue(lpCoins)
  return coins?.length ? coins.map(coin => coin.symbol).join('/') : symbol
}

/** The most tokens a `TokenIcons` group shows. Past it, a counter shows how many are left out. */
export const MAX_TOKEN_ICONS = 4

/**
 * How many tokens stay visible next to the counter:
 * - `dex`: the counter takes the last slot of the 2x2 grid.
 * - `llamalend`: the counter covers the bottom half of a market icon pill, so only the top row stays visible.
 */
export const SHOWN_TOKENS_WITH_COUNTER = { dex: MAX_TOKEN_ICONS - 1, llamalend: 2 } as const

export type TokenCounterLayout = keyof typeof SHOWN_TOKENS_WITH_COUNTER

/** How many tokens the counter shows, 0 when they all fit. */
export const getHiddenTokenCount = (tokenCount: number, layout: TokenCounterLayout) =>
  tokenCount > MAX_TOKEN_ICONS ? tokenCount - SHOWN_TOKENS_WITH_COUNTER[layout] : 0
