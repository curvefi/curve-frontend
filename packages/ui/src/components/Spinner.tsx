import CircularProgress from '@mui/material/CircularProgress'
import type { TypographyVariantKey } from '@ui/features/themes/typography'
import type { SxProps } from '@ui/lib/mui'

type SpinnerProps = {
  /** Whether to inherit theme color or use secondary text color. Defaults to false. */
  useTheme?: boolean
  sx?: SxProps
} & ({ typographyVariant: TypographyVariantKey; size?: never } | { typographyVariant?: never; size?: number })

export const Spinner = ({ useTheme = false, typographyVariant, size = 20, sx }: SpinnerProps) => (
  <CircularProgress
    size={typographyVariant ? '1em' : size}
    sx={{
      typography: typographyVariant, //  MUI applies the variant’s full text styling
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      margin: '0 auto',
      color: useTheme ? theme => theme.palette.text.secondary : 'inherit',
      ...sx,
    }}
  />
)
