import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { applySxProps, borderStyle, type SxProps } from '@ui/lib/mui'
import type { TokenIconsSize } from './TokenIcons'

type TokenIconsCounterProps = {
  /** How many tokens are left out */
  count: number
  /** Size of the token group it belongs to. At `md` there is only room for the "+". */
  size: TokenIconsSize
  sx?: SxProps
}

/** The "+N" box of a token group that has more tokens than it can show. */
export const TokenIconsCounter = ({ count, size, sx }: TokenIconsCounterProps) => (
  <Box
    data-testid="token-icons-extra-count"
    sx={applySxProps(
      {
        display: 'grid',
        placeContent: 'center', // also centers text taller than the box, e.g. in a small market icon pill
        backgroundColor: t => t.design.Layer[2].Fill,
        border: borderStyle,
        userSelect: 'none',
      },
      sx,
    )}
  >
    <Typography variant={size === 'md' ? 'buttonXxs' : 'buttonXs'} color="textPrimary">
      +{size !== 'md' && count}
    </Typography>
  </Box>
)
