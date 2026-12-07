import { toValue } from '@ui/features/queries/util'
import type { IconToken } from './TokenIcon'

/** The coins' symbols for an LP token, e.g. reUSD/sfrxUSD, otherwise the token's symbol */
export const getTokenTooltip = ({ symbol, lpCoins }: IconToken) => {
  const coins = lpCoins && toValue(lpCoins)
  return coins?.length ? coins.map(coin => coin.symbol).join('/') : symbol
}

/** The most tokens a `TokenIcons` group shows. Past it, the counter takes the last slot. */
export const MAX_TOKEN_ICONS = 4

/** How many tokens the counter shows, 0 when they all fit. */
export const getHiddenTokenCount = (tokenCount: number) =>
  tokenCount > MAX_TOKEN_ICONS ? tokenCount - (MAX_TOKEN_ICONS - 1) : 0
