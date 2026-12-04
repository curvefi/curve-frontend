import type { Amount } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import { VERTICAL_CENTER_TEXT } from '@ui/features/forms/controls/LargeTokenInput/large-token-input.utils'
import { type QueryOrValue, toQuery } from '@ui/features/queries/util'
import type { SxProps } from '@ui/lib/mui'

/**
 * Displays a balance amount with optional loading and disabled states.
 * @see `Balance` component to include a prefix, symbol, tooltip, notional values, and clickable behavior.
 */
export const BalanceAmount = <T extends Amount>({
  children,
  disabled,
  testId = 'balance-value',
  sx,
}: {
  disabled?: boolean
  children: QueryOrValue<T> | undefined
  testId?: string
  sx?: SxProps
}) => (
  <TypographySkeleton
    query={toQuery(children)}
    placeholder="amount"
    format={value => formatNumber(value, 'token.compact')}
    className="balance"
    variant="highlightXs"
    {...(children != null && { 'data-testid': testId })}
    data-value={children ?? ''}
    skeletonSx={sx}
    sx={{
      ...VERTICAL_CENTER_TEXT,
      color: t => t.design.Inputs.Text[disabled ? 'Disabled' : children == null ? 'MetaSubtle' : 'Value'],
      ...sx,
    }}
  />
)
