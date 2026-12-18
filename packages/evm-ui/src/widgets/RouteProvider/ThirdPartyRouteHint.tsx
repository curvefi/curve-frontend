import type { RouteResponse } from '@evm-ui/queries/router-api/types'
import { getRelativeDifference } from '@evm-ui/queries/router-api/utils'
import { fromWei } from '@evm-ui/utils'
import { RouteProviderLabels } from '@evm-ui/widgets/RouteProvider/RouteProviders'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import { decimalMinus } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'

/** Tells the user that a third-party route they have not opted into would return more than the selected route. */
export const ThirdPartyRouteHint = ({
  route,
  selectedRoute,
  symbol,
  decimals,
  onReview,
}: {
  route: RouteResponse
  selectedRoute: RouteResponse
  symbol: string | undefined
  decimals: number
  onReview: () => void
}) => {
  const amount = formatToken(
    fromWei(decimalMinus(route.amountOut[0], selectedRoute.amountOut[0]), decimals),
    symbol,
    'amount',
  )
  const percent = formatNumber(getRelativeDifference(route.amountOut[0], selectedRoute.amountOut[0]), 'percent.delta')
  return (
    <Typography variant="bodyXsRegular" color="textTertiary" data-testid="third-party-routes-hint">
      {t`${RouteProviderLabels[route.router]} returns ${amount} more (${percent}). Needs your approval.`}{' '}
      <Button
        variant="inline"
        color="ghost"
        size="extraSmall"
        onClick={onReview}
        sx={{ color: 'textHighlight', font: 'inherit' }}
        data-testid="third-party-routes-review"
      >
        {t`Review`}
      </Button>
    </Typography>
  )
}
