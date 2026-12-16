import { useMemo } from 'react'
import type { RouteQueries, RouteResponse } from '@evm-ui/queries/router-api/types'
import { RouteComparisonChip } from '@evm-ui/widgets/RouteProvider/RouteComparisonChip'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { maybe, notFalsy } from '@primitives/objects.utils'
import type { RouteProvider } from '@primitives/router.utils'
import { Accordion } from '@ui/components/Accordion'
import { ErrorIconButton } from '@ui/components/ErrorIconButton'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import { q } from '@ui/features/queries/util'
import { LoadingAnimation } from '@ui/features/themes/design/0_primitives'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { ReloadIcon } from '@ui/icons/ReloadIcon'
import { decimalMax } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { RouteProviderCard, type RouteProviderCardProps } from './RouteProviderCard'
import { RouteProviderIcons, RouteProviderLabels } from './RouteProviders'

const { Spacing } = SizesAndSpaces

export type RouteProvidersAccordionProps = {
  queries: RouteQueries
  enabled: boolean
  selectedRoute: RouteResponse | undefined
  selectedRouteProvider: RouteProvider | undefined
  onChange: (routeProvider: RouteProvider) => void
  tokenOut: RouteProviderCardProps['tokenOut']
  isExpanded: boolean
  onToggle: () => void
  onRefresh: () => void
  chainId: number
  routeProviders: readonly RouteProvider[]
}

export const RouteProvidersAccordion = ({
  queries,
  enabled,
  selectedRoute,
  selectedRouteProvider,
  onChange,
  tokenOut,
  isExpanded,
  onToggle,
  onRefresh,
  chainId,
  routeProviders,
}: RouteProvidersAccordionProps) => {
  const queryList = useMemo(() => routeProviders.map(provider => queries[provider]), [routeProviders, queries])
  const maxAmountOut = useMemo(
    () => queries && decimalMax(...notFalsy(...queryList.flatMap(route => route.data?.amountOut))),
    [queryList, queries],
  )
  const Icon = selectedRoute ? RouteProviderIcons[selectedRoute.router] : null
  const allError = queryList.every(r => r.error)
  const allLoading = queryList.every(r => r.isLoading)
  const anyFetching = queryList.some(r => r.isFetching)
  return (
    enabled && (
      <Accordion
        ghost
        title={t`Route provider`}
        size="extraSmall"
        testId="route-provider-accordion"
        info={
          allError ? (
            <ErrorIconButton
              error={t`Cannot fetch any routes. Please try again later.`}
              size="extraExtraSmall"
              interactive={false} // accordion is a button, we cannot have button-in-button
            />
          ) : (
            !isExpanded &&
            (selectedRouteProvider || allLoading ? (
              <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xs }}>
                {Icon && <Icon />}
                <TypographySkeleton
                  query={q({
                    data: selectedRouteProvider && RouteProviderLabels[selectedRouteProvider],
                    isLoading: allLoading,
                    error: maybe(selectedRouteProvider, r => queries[r].error) ?? null,
                  })}
                  placeholder="routeProvider"
                  variant="bodyXsRegular"
                  color="textPrimary"
                  disableErrorButton // accordion is a button, we cannot have button-in-button
                />
                {selectedRoute && (
                  <RouteComparisonChip maxAmountOut={maxAmountOut} amountOut={selectedRoute.amountOut} />
                )}
              </Stack>
            ) : (
              '-'
            ))
          )
        }
        expanded={isExpanded}
        toggle={onToggle}
      >
        <Stack sx={{ gap: Spacing.sm }}>
          <Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="headingXsBold" color="textSecondary">
                {t`Select a route`}
              </Typography>
              <IconButton
                size="extraExtraSmall"
                onClick={() => void onRefresh()}
                aria-label={t`Refresh routes`}
                disabled={anyFetching}
                data-testid="refresh-button"
              >
                <ReloadIcon sx={{ ...(anyFetching && LoadingAnimation) }} />
              </IconButton>
            </Stack>
            <Typography variant="bodyXsRegular" color="textTertiary">
              {t`Best route is selected based on net output after gas fees (only when possible to calculate).`}
            </Typography>
          </Stack>
          <Stack sx={{ gap: Spacing.xs }}>
            {/* we don't need to handle routeProviders.length === 0, this component shouldn't be displayed in that case */}
            {routeProviders.map(provider => (
              <RouteProviderCard
                key={provider}
                tokenOut={tokenOut}
                isSelected={provider === selectedRouteProvider}
                routeProvider={provider}
                query={queries[provider]}
                bestOutputAmount={maxAmountOut}
                onSelect={onChange}
                chainId={chainId}
              />
            ))}
          </Stack>
        </Stack>
      </Accordion>
    )
  )
}
