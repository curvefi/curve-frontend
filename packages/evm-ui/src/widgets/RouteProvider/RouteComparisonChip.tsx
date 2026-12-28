import { getRelativeDifference } from '@evm-ui/queries/router-api/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { Badge } from '@ui/components/Badge'
import { t } from '@ui/lib/i18n'

export const RouteComparisonChip = ({
  maxAmountOut,
  amountOut,
}: {
  maxAmountOut: Decimal | undefined
  amountOut: Decimal[]
}) => (
  <Badge
    {...(maxAmountOut &&
      (amountOut.includes(maxAmountOut)
        ? { 'aria-label': t`Best price`, label: t`Best price`, color: 'active' }
        : {
            'aria-label': t`Price difference`,
            label: formatNumber(getRelativeDifference(amountOut[0], maxAmountOut), 'percent.rate'),
            color: 'alert',
          }))}
    size="extraSmall"
  />
)
