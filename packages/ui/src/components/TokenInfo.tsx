import type { ReactNode } from 'react'
import type { IconButtonProps } from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import type { TypographyProps } from '@mui/material/Typography'
import { type QueryOrValue, type QueryProp, toQuery } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { applySxProps, SxProps } from '@ui/lib/mui'
import { ErrorIconButton } from './ErrorIconButton'
import { PLACEHOLDERS } from './Skeleton'
import { Spinner } from './Spinner'
import { TokenIcon, type Size, type TokenIconProps } from './TokenIcon'
import { TypographySkeleton } from './TypographySkeleton'

const { Spacing } = SizesAndSpaces

type TokenInfoBaseProps = {
  iconPosition: 'left' | 'right'
  iconAlignment?: 'start' | 'center' | 'end'
  primary: QueryOrValue<ReactNode>
  secondary?: QueryOrValue<ReactNode>
  boldPrimary?: boolean
}

export type TokenInfoTokenIconProps = TokenInfoBaseProps & {
  token: NonNullable<TokenIconProps['token']>
  blockchainId: string
  showChainIcon?: boolean
  iconSize?: Size
  icon?: never
  sx?: SxProps
}

type TokenInfoCustomIconProps = TokenInfoBaseProps & {
  icon?: ReactNode
  token?: never
  blockchainId?: never
  showChainIcon?: never
  iconSize?: never
  sx?: SxProps
}

export type TokenInfoProps = TokenInfoTokenIconProps | TokenInfoCustomIconProps

const TokenInfoItem = ({
  value,
  iconSize,
  ...typographyProps
}: { value: QueryProp<ReactNode>; iconSize: IconButtonProps['size'] } & Pick<TypographyProps, 'variant' | 'color'>) => (
  <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xxs }}>
    {value.error && <ErrorIconButton error={value.error} size={iconSize} />}
    {value.isLoading && value.data != null && <Spinner size={16} sx={{ margin: 0 }} />}
    <TypographySkeleton query={value} placeholder={PLACEHOLDERS.amount} {...typographyProps} noWrap />
  </Stack>
)

export const TokenInfo = (props: TokenInfoProps) => {
  const { iconPosition, iconAlignment = 'center', primary, secondary, boldPrimary } = props
  const tokenIcon =
    'token' in props ? (
      <TokenIcon
        blockchainId={props.blockchainId}
        token={props.token}
        size={props.iconSize ?? 'lg'}
        showChainIcon={props.showChainIcon}
      />
    ) : (
      props.icon
    )

  return (
    <Stack direction="row" sx={applySxProps({ gap: Spacing.xs, alignItems: iconAlignment }, props.sx)}>
      {iconPosition === 'left' && tokenIcon}

      <Stack sx={{ gap: Spacing.xxs, alignItems: iconPosition === 'right' ? 'end' : 'start' }}>
        <TokenInfoItem
          value={toQuery(primary)}
          variant={boldPrimary ? 'tableCellValueStrong' : 'tableCellValue'}
          iconSize="extraSmall"
        />

        {secondary && (
          <TokenInfoItem
            value={toQuery(secondary)}
            variant="tableCellSupport"
            color="textSecondary"
            iconSize="extraExtraSmall"
          />
        )}
      </Stack>

      {iconPosition === 'right' && tokenIcon}
    </Stack>
  )
}
