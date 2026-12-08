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

const ICON_SIZE = 24
const PILLS_WIDTH = 22
const PILLS_HEIGHT = 20
const TOKEN_SIZE = 21

const percentOf = (part: number, whole: number) => `${(100 * part) / whole}%`

const PILLS_PATH =
  'M7.65217 2C8.70833 2 9.49354 2.26069 10.1658 3.25C10.5484 3.81298 11.4516 3.81298 11.8342 3.25C12.5065 2.26069 13.2917 2 14.3478 2H18.1739C20.287 2 22 3.49238 22 5.33333V18.6667C22 20.5076 20.287 22 18.1739 22H14.3478C13.3856 22 12.5066 21.7391 11.8345 20.75C11.4518 20.1869 10.5482 20.1869 10.1655 20.75C9.49338 21.7391 8.61439 22 7.65217 22H3.82609C1.713 22 0 20.5076 0 18.6667V5.33333C0 3.49238 1.713 2 3.82609 2H7.65217Z'

const PILLS_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PILLS_WIDTH} ${ICON_SIZE}" preserveAspectRatio="none"><path d="${PILLS_PATH}"/></svg>`,
)}") center / 100% 100% no-repeat`

export type MarketIconSize = Extract<TokenIconsSize, 'xl' | 'xxl' | '3xl' | '4xl'> // lower than xl: too difficult to distinguish icons, especially with LP tokens

const Pill = ({ blockchainId, token, size }: { blockchainId: string; token: IconToken; size: MarketIconSize }) => {
  const { data: lpCoins, isLoading } = toQuery(token.lpCoins ?? null)
  const hiddenCount = getHiddenTokenCount(lpCoins?.length ?? 0, 'topRow')
  const label = getTokenTooltip(token)
  return (
    <Tooltip title={label} placement="top">
      <Box
        data-testid={`market-icon-${token.symbol}`}
        role="img"
        aria-label={label}
        sx={{
          position: 'relative',
          overflow: 'hidden',
          width: '50%',
          height: percentOf(PILLS_HEIGHT, ICON_SIZE),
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
            width: percentOf(TOKEN_SIZE, PILLS_WIDTH / 2),
            height: percentOf(TOKEN_SIZE, PILLS_HEIGHT),
          }}
        >
          <WithSkeleton loading={isLoading} category="content.tokenIconFill">
            <TokenIcons
              blockchainId={blockchainId}
              tokens={lpCoins?.length ? lpCoins : [{ address: token.address, symbol: token.symbol }]}
              showTooltips={false}
              fill
              overflowMode="topRow"
            />
          </WithSkeleton>
        </Box>
        {hiddenCount > 0 && (
          <TokenIconsCounter
            count={hiddenCount}
            size={size}
            sx={{ position: 'absolute', insetInline: 0, bottom: 0, minHeight: 'calc(100% / 3)' }}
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
        inset: `0 ${percentOf((ICON_SIZE - PILLS_WIDTH) / 2, ICON_SIZE)}`,
        display: 'flex',
        alignItems: 'center',
        mask: PILLS_MASK,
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
