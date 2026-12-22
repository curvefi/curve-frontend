import { getChainName } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { useEstimateGasValue } from '@evm-ui/queries/gas-info.query'
import type { RouteQuery } from '@evm-ui/queries/router-api/types'
import { fromWei } from '@evm-ui/utils'
import { RouteComparisonChip } from '@evm-ui/widgets/RouteProvider/RouteComparisonChip'
import { RouteProviderIcons, RouteProviderLabels } from '@evm-ui/widgets/RouteProvider/RouteProviders'
import { ThirdPartyTag } from '@evm-ui/widgets/RouteProvider/ThirdPartyTag'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybes } from '@primitives/objects.utils'
import {
  getRouteInteractivity,
  isExternalRouteProvider,
  type RouteInteractivity,
  type RouteProvider,
} from '@primitives/router.utils'
import { SelectableCard } from '@ui/components/SelectableCard'
import { Tooltip } from '@ui/components/Tooltip'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import { WithWrapper } from '@ui/components/WithWrapper'
import { mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { LoadingAnimation } from '@ui/features/themes/design/0_primitives'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { FireIcon } from '@ui/icons/FireIcon'
import { ReloadIcon } from '@ui/icons/ReloadIcon'
import { t } from '@ui/lib/i18n'
import type { SxProps } from '@ui/lib/mui'

const { Spacing, IconSize } = SizesAndSpaces

export type RouteProviderCardProps = {
  query: RouteQuery
  tokenOut: Partial<{ symbol: string | undefined; address: Address; decimals: number }> & { usdRate: QueryProp<number> }
  isSelected: boolean
  bestOutputAmount: Decimal | undefined
  routeProvider: RouteProvider
  onSelect: (provider: RouteProvider) => void
  chainId: number
  isThirdPartyEnabled: boolean
}

const MUTED_SX = { opacity: 0.5 }
const ROWS_SX: Record<RouteInteractivity, SxProps> = {
  selectable: {},
  locked: MUTED_SX,
  unavailable: { ...MUTED_SX, pointerEvents: 'none', cursor: 'not-allowed' },
}

export const RouteProviderCard = ({
  query: { data: route, error, isLoading, isFetching, enabled },
  tokenOut: { symbol: toTokenSymbol, usdRate, decimals },
  isSelected,
  bestOutputAmount,
  onSelect,
  routeProvider,
  chainId,
  isThirdPartyEnabled,
}: RouteProviderCardProps) => {
  const out = maybes([route, decimals], ({ amountOut }, decimals) => fromWei(amountOut[0], decimals))
  const { data: gasEstimate } = useEstimateGasValue(chainId, route?.gas)
  const Icon = RouteProviderIcons[routeProvider]
  const disabledTooltip = t`${RouteProviderLabels[routeProvider]} is unavailable on ${getChainName(chainId)}.`
  const isThirdParty = isExternalRouteProvider(routeProvider)
  const interactivity = getRouteInteractivity(routeProvider, enabled, isThirdPartyEnabled)
  return (
    <WithWrapper shouldWrap={interactivity === 'unavailable'} Wrapper={Tooltip} title={disabledTooltip}>
      <SelectableCard
        onClick={interactivity === 'selectable' ? () => onSelect(routeProvider) : undefined}
        disabled={interactivity === 'locked'}
        isSelected={isSelected}
        isError={!!error}
        data-testid="route-provider-card"
        sx={{ padding: Spacing.sm.desktop }}
      >
        <Stack data-testid="route-provider-rows" sx={{ gap: Spacing.xxs, width: '100%', ...ROWS_SX[interactivity] }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: Spacing.xxs }}>
              <TypographySkeleton
                query={mapQuery({ data: out, isLoading, error }, value => formatNumber(value, 'token.amount'))}
                placeholder="amount"
                variant="tableCellValueStrong"
                component="p"
                color="textPrimary"
                data-testid="route-provider-amount"
              />
              {toTokenSymbol && (
                <Typography variant="bodyXsRegular" component="span" color="textSecondary">
                  {toTokenSymbol}
                </Typography>
              )}
            </Box>
            <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xxs }}>
              <Icon />
              <Typography variant="bodyXsRegular" color="textSecondary">
                {RouteProviderLabels[routeProvider]}
              </Typography>
              {isThirdParty && <ThirdPartyTag />}
            </Stack>
          </Stack>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Stack direction="row" sx={{ gap: Spacing.xxs, alignItems: 'center' }}>
              <TypographySkeleton
                query={q({
                  data: maybes(
                    [out, usdRate.data],
                    (out, usd) => `~${formatNumber(parseFloat(out) * usd, 'usd.notional')}`,
                  ),
                  isLoading: isLoading || usdRate.isLoading,
                  error: error ? null : usdRate.error, // avoid two errors visible, usd generally errors if value errors
                })}
                placeholder="usd"
                fallback={t`No route available`}
                variant="bodyXsRegular"
                color="textTertiary"
                data-testid="route-provider-usd"
              />
              {isFetching && <ReloadIcon sx={{ ...LoadingAnimation, width: IconSize.xxs, height: IconSize.xxs }} />}
            </Stack>
            <Stack direction="row" sx={{ gap: Spacing.sm, alignItems: 'center' }}>
              {gasEstimate?.estGasCostUsd != null && !isFetching && (
                <Stack direction="row">
                  <FireIcon sx={{ width: IconSize.xs, height: IconSize.xs, color: 'textTertiary' }} />
                  <Typography variant="bodyXsRegular" color="textTertiary">
                    {formatNumber(gasEstimate.estGasCostUsd, 'usd.notional')}
                  </Typography>
                </Stack>
              )}
              {!error && route && <RouteComparisonChip maxAmountOut={bestOutputAmount} amountOut={route.amountOut} />}
            </Stack>
          </Stack>
        </Stack>
      </SelectableCard>
    </WithWrapper>
  )
}
