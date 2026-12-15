import type { Amount } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import { VERTICAL_CENTER_TEXT } from '@ui/features/forms/controls/LargeTokenInput/large-token-input.utils'
import { mapQuery, type QueryOrValue, toQuery, toValue } from '@ui/features/queries/util'
import type { SxProps } from '@ui/lib/mui'

/**
 * Displays a balance amount with optional loading and disabled states.
 * @see `Balance` component to include a prefix, symbol, tooltip, notional values, and clickable behavior.
 */
export const BalanceAmount = <T extends Amount>({
  children,
  disabled,
  testId = 'balance-value',
  component,
  sx,
}: {
  disabled?: boolean
  children: QueryOrValue<T> | undefined
  testId?: string
  component?: 'span'
  sx?: SxProps
}) => (
  <TypographySkeleton
    query={mapQuery(toQuery(children), value => formatNumber(value, 'token.compact'))}
    placeholder="amount"
    className="balance"
    variant="highlightXs"
    component={component}
    {...maybe(toValue(children), data => ({ 'data-testid': testId, 'data-value': data }))}
    skeletonSx={sx}
    sx={{
      ...VERTICAL_CENTER_TEXT,
      color: t => t.design.Inputs.Text[disabled ? 'Disabled' : toValue(children) == null ? 'MetaSubtle' : 'Value'],
      ...sx,
    }}
  />
)
