import Box from '@mui/material/Box'
import { Tooltip } from '@ui/components/Tooltip'
import { toQuery } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { getHiddenTokenCount, getTokenTooltip } from './token-icon.utils'
import type { IconToken } from './TokenIcon'
import { TokenIcons, type TokenIconsSize } from './TokenIcons'
import { TokenIconsCounter } from './TokenIconsCounter'
import { WithSkeleton } from './WithSkeleton'

const { IconSize, BorderWidth } = SizesAndSpaces
const OUTLINE_WIDTH = BorderWidth.hairline

// Measurements of the Figma icon, in its 24x24 grid
const ICON_SIZE = 24
const PILLS_WIDTH = 22 // both pills together, centered in the icon
const PILLS_HEIGHT = 20 // from y 2 to 22
const PILL_WIDTH = PILLS_WIDTH / 2
const TOKEN_SIZE = 21 // the token icon behind each pill, centered on it

const percentOf = (part: number, whole: number) => `${(100 * part) / whole}%`

/** Two pills joined in the middle, drawn in a box as wide as the pills and as high as the icon. */
const PILLS_PATH =
  'M7.65217 2C8.70833 2 9.49354 2.26069 10.1658 3.25C10.5484 3.81298 11.4516 3.81298 11.8342 3.25C12.5065 2.26069 13.2917 2 14.3478 2H18.1739C20.287 2 22 3.49238 22 5.33333V18.6667C22 20.5076 20.287 22 18.1739 22H14.3478C13.3856 22 12.5066 21.7391 11.8345 20.75C11.4518 20.1869 10.5482 20.1869 10.1655 20.75C9.49338 21.7391 8.61439 22 7.65217 22H3.82609C1.713 22 0 20.5076 0 18.6667V5.33333C0 3.49238 1.713 2 3.82609 2H7.65217Z'

const PILLS_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PILLS_WIDTH} ${ICON_SIZE}" preserveAspectRatio="none"><path d="${PILLS_PATH}"/></svg>`,
)}") center / 100% 100% no-repeat`

const PILLS_INSET_X = percentOf((ICON_SIZE - PILLS_WIDTH) / 2, ICON_SIZE)
const PILLS_INSET_Y = percentOf((ICON_SIZE - PILLS_HEIGHT) / 2, ICON_SIZE)
// Percentages of a pill box, which is as high as the icon, not the pill shape
const COUNTER_MIN_HEIGHT = percentOf(PILLS_HEIGHT / 3, ICON_SIZE) // so it reaches the coins above it
const TOKEN_HEIGHT = percentOf(TOKEN_SIZE, ICON_SIZE)
const TOKEN_WIDTH = percentOf(TOKEN_SIZE, PILL_WIDTH)

/** From 40px, the smallest size where the pills and their coins stay readable. Same names and sizes as `TokenIcons`. */
export type MarketIconSize = Extract<TokenIconsSize, 'xl' | 'xxl' | '3xl' | '4xl'>

/**
 * Shows the middle of the token icon, or of its LP coins laid out like the DEX token icons, cut by the pill.
 * Past `MAX_TOKEN_ICONS` coins, the top row stays and a counter covers the bottom of the pill.
 */
const Pill = ({ blockchainId, token, size }: { blockchainId: string; token: IconToken; size: MarketIconSize }) => {
  const { data: lpCoins, isLoading } = toQuery(token.lpCoins ?? null)
  const hiddenCount = getHiddenTokenCount(lpCoins?.length ?? 0, 'llamalend')
  return (
    <Tooltip title={getTokenTooltip(token)} placement="top">
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          width: '50%',
          height: '100%',
          // A neutral background makes the skeleton visible
          backgroundColor: t => (isLoading ? t.design.Layer[3].Fill : t.design.Color.Primary[500]),
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: TOKEN_WIDTH,
            height: TOKEN_HEIGHT,
          }}
        >
          <WithSkeleton loading={isLoading} category="content.tokenIconFill">
            <TokenIcons
              blockchainId={blockchainId}
              tokens={lpCoins?.length ? lpCoins : [{ address: token.address, symbol: token.symbol }]}
              size={size}
              showTooltips={false}
              fill
              overflowMode="topRow"
            />
          </WithSkeleton>
        </Box>
        {hiddenCount > 0 && (
          // At the bottom of the pill, as high as its text but at least a third of the pill, and cut to shape by the mask
          <TokenIconsCounter
            count={hiddenCount}
            size={size}
            sx={{ position: 'absolute', insetInline: 0, bottom: PILLS_INSET_Y, minHeight: COUNTER_MIN_HEIGHT }}
          />
        )}
      </Box>
    </Tooltip>
  )
}

export type MarketIconProps = {
  blockchainId: string
  collateralToken: IconToken
  borrowToken: IconToken
  /** Size of the complete icon, the same as a `TokenIcons` group of that size. */
  size?: MarketIconSize
}

/**
 * The icon of a lending market: two pills joined in the middle, the collateral token on the left and the borrow token on
 * the right. An LP token shows its coins inside its pill, so the two sides of the market stay apart.
 */
export const MarketIcon = ({ blockchainId, collateralToken, borrowToken, size = 'xl' }: MarketIconProps) => (
  <Box
    data-testid="market-icon"
    sx={{
      position: 'relative',
      flexShrink: 0,
      width: IconSize[size],
      height: IconSize[size],
      // The outline follows the masked pills because a drop shadow is drawn from the visible pixels.
      filter: t =>
        [`${OUTLINE_WIDTH} 0`, `-${OUTLINE_WIDTH} 0`, `0 ${OUTLINE_WIDTH}`, `0 -${OUTLINE_WIDTH}`]
          .map(offset => `drop-shadow(${offset} 0 ${t.design.Layer[1].Outline})`)
          .join(' '),
    }}
  >
    <Box
      sx={{
        position: 'absolute',
        inset: `0 ${PILLS_INSET_X}`,
        display: 'flex',
        mask: PILLS_MASK,
        // Line between the two pills
        '&::after': {
          content: '""',
          position: 'absolute',
          insetBlock: 0,
          left: '50%',
          width: BorderWidth.thin,
          transform: 'translateX(-50%)',
          backgroundColor: t => t.design.Color.Neutral[25],
        },
      }}
    >
      <Pill blockchainId={blockchainId} token={collateralToken} size={size} />
      <Pill blockchainId={blockchainId} token={borrowToken} size={size} />
    </Box>
  </Box>
)
