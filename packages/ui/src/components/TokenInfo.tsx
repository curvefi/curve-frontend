import type { ComponentProps, ReactNode } from 'react'
import Stack from '@mui/material/Stack'
import { q, type QueryOrValue, type QueryProp, toQuery } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { applySxProps, SxProps } from '@ui/lib/mui'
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
  value: { data, error, isLoading },
  ...typographyProps
}: { value: QueryProp<ReactNode> } & Pick<ComponentProps<typeof TypographySkeleton>, 'variant' | 'color'>) => (
  <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xxs }}>
    {isLoading && data != null && <Spinner size={16} sx={{ margin: 0 }} />}
    <TypographySkeleton query={q({ data, error, isLoading })} placeholder="amount" {...typographyProps} noWrap />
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
        <TokenInfoItem value={toQuery(primary)} variant={boldPrimary ? 'tableCellValueStrong' : 'tableCellValue'} />

        {secondary && <TokenInfoItem value={toQuery(secondary)} variant="tableCellSupport" color="textSecondary" />}
      </Stack>

      {iconPosition === 'right' && tokenIcon}
    </Stack>
  )
}
