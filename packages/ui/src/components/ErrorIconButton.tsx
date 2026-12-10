import { type IconButtonProps } from '@mui/material/IconButton'
import { useTheme } from '@mui/material/styles'
import { notFalsy } from '@primitives/objects.utils'
import { CopyIconButton } from '@ui/components/CopyIconButton'
import { Sizing } from '@ui/features/themes/design/0_primitives'
import { TYPOGRAPHY_VARIANTS, type TypographyVariantKey } from '@ui/features/themes/typography'
import { ExclamationTriangleIcon } from '@ui/icons/ExclamationTriangleIcon'
import { t } from '@ui/lib/i18n'

const ErrorButtonSize = {
  xs: 'extraExtraSmall',
  sm: 'extraExtraSmall',
  md: 'extraSmall',
  lg: 'extraSmall',
  xl: 'small',
  xxl: 'medium',
  [Sizing[200]]: 'extraSmall',
} satisfies Record<(typeof TYPOGRAPHY_VARIANTS)[TypographyVariantKey]['fontSize'], NonNullable<IconButtonProps['size']>>

const getShortMessage = (error: Error | string | boolean) =>
  (error as Error).message || (error as { reason?: string }).reason || error.toString() || 'Unknown error'

export const ErrorIconButton = ({
  error,
  typographyVariant,
  size,
  interactive = true,
}: { error: Error | string | boolean; interactive?: boolean } & (
  | { typographyVariant: TypographyVariantKey; size?: never }
  | { typographyVariant?: never; size: NonNullable<IconButtonProps['size']> }
)) => {
  const overrides = useTheme().design.Text.TypographyVariantOverrides // Chad changes bodyMRegular/bodyMBold from md to sm
  return (
    <CopyIconButton
      copyText={notFalsy(getShortMessage(error), error.toString(), (error as Error)?.stack).join('\n')}
      label={notFalsy(interactive && `(${t`Click to copy error to clipboard`})`, getShortMessage(error)).join(' ')}
      confirmationText={t`Error copied to clipboard`}
      interactive={interactive}
      size={
        typographyVariant == null
          ? size
          : ErrorButtonSize[overrides[typographyVariant]?.fontSize ?? TYPOGRAPHY_VARIANTS[typographyVariant].fontSize]
      }
      data-error={error.toString()}
    >
      <ExclamationTriangleIcon sx={{ color: theme => theme.design.Text.TextColors.Feedback.Error }} />
    </CopyIconButton>
  )
}
