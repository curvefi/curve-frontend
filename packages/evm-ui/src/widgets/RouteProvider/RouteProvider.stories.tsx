import { type ComponentProps, useCallback, useEffect, useMemo, useRef } from 'react'
import { ethAddress } from 'viem'
import { WagmiProvider } from 'wagmi'
import { createImpersonationConfig } from '@evm-ui/features/connect-wallet/impersonation/impersonation-config.ts'
import { getGasInfoOptions } from '@evm-ui/queries/gas-info.query'
import { getTokenUsdRateQueryOptions } from '@evm-ui/queries/token-usd-rate.query'
import { mockRouteQueries, mockRoutes, mockThirdPartyRoutes } from '@evm-ui/widgets/RouteProvider/route.mock'
import Box from '@mui/material/Box'
import { fromEntries, mapRecord } from '@primitives/objects.utils'
import { RouteProviders } from '@primitives/router.utils'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { TestQueryProvider } from '@ui/features/queries/test-query.provider.test'
import { constQ, q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useResettableState } from '@ui/hooks/useResettableState'
import { type RouteProvidersAccordionProps, RouteProvidersAccordion } from './RouteProvidersAccordion'

const { MaxWidth } = SizesAndSpaces
const mockedWagmiConfig = createImpersonationConfig()

const RouteProviderStory = ({
  isExpanded: givenExpanded,
  isLoading: givenIsLoading,
  isFetching = false,
  queries: routes,
  queryData,
  selectedRoute: givenSelectedRoute,
  selectedRouteProvider: givenSelectedRouteProvider,
  thirdPartyRoutes,
  ...args
}: RouteProvidersAccordionProps & {
  isLoading?: boolean
  isFetching?: boolean
  queryData?: ComponentProps<typeof TestQueryProvider>['data']
}) => {
  const [selectedRouteProvider, setSelectedRouteProvider] = useResettableState(
    givenSelectedRouteProvider ?? givenSelectedRoute?.router,
    [givenSelectedRouteProvider, givenSelectedRoute],
  )
  const [isLoading, setIsLoading] = useResettableState(givenIsLoading ?? false, [givenIsLoading])
  const [isThirdPartyEnabled, setThirdPartyEnabled] = useResettableState(thirdPartyRoutes.isEnabled, [
    thirdPartyRoutes.isEnabled,
  ])
  const [isExpanded, setIsExpanded] = useResettableState(givenExpanded ?? false, [givenExpanded])
  const refreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(refreshTimeoutRef.current), [])

  return (
    <WagmiProvider config={mockedWagmiConfig}>
      <TestQueryProvider data={queryData ?? []}>
        <Box sx={{ maxWidth: MaxWidth.actionCard }}>
          <RouteProvidersAccordion
            {...args}
            queries={useMemo(
              () => mapRecord(routes, (_, route) => ({ ...route, isLoading, isFetching: isLoading || isFetching })),
              [isLoading, isFetching, routes],
            )}
            selectedRoute={selectedRouteProvider && (routes[selectedRouteProvider]?.data ?? undefined)}
            selectedRouteProvider={selectedRouteProvider}
            thirdPartyRoutes={{ ...thirdPartyRoutes, isEnabled: isThirdPartyEnabled, onChange: setThirdPartyEnabled }}
            onChange={setSelectedRouteProvider}
            isExpanded={isExpanded}
            onToggle={useCallback(() => setIsExpanded(v => !v), [setIsExpanded])}
            onRefresh={useCallback(() => {
              clearTimeout(refreshTimeoutRef.current)
              setIsLoading(true)
              refreshTimeoutRef.current = setTimeout(() => setIsLoading(false), 1000)
            }, [setIsLoading])}
          />
        </Box>
      </TestQueryProvider>
    </WagmiProvider>
  )
}

const meta: Meta<typeof RouteProviderStory> = {
  title: 'EVM UI/Widgets/RouteProvider',
  component: RouteProviderStory,
  args: {
    chainId: 1,
    queries: mockRouteQueries(mockRoutes),
    routeProviders: RouteProviders,
    selectedRoute: mockRoutes[0],
    selectedRouteProvider: mockRoutes[0].router,
    tokenOut: { symbol: 'crvUSD', decimals: 18, usdRate: constQ(1) },
    isExpanded: false,
    onChange: () => undefined,
    onToggle: () => undefined,
    onRefresh: () => undefined,
    enabled: true,
    thirdPartyRoutes: mockThirdPartyRoutes,
  },
}

export default meta

type Story = StoryObj<typeof meta>

export const Collapsed: Story = {}

export const Expanded: Story = { args: { isExpanded: true } }

export const ThirdPartyRoutesEnabled: Story = {
  args: { isExpanded: true, thirdPartyRoutes: { ...mockThirdPartyRoutes, isEnabled: true } },
}

export const ThirdPartyRouteSelected: Story = {
  args: {
    ...ThirdPartyRoutesEnabled.args,
    selectedRoute: mockRoutes.find(({ router }) => router === 'enso'),
    selectedRouteProvider: 'enso',
  },
}

export const ClosedWithThirdPartyHint: Story = {
  args: {
    queries: mockRouteQueries(
      mockRoutes.map(route => (route.router === '0x' ? { ...route, amountOut: ['69514200000000000000'] } : route)),
    ),
  },
}

export const GasEstimate: Story = {
  args: {
    isExpanded: true,
    queryData: [
      [getTokenUsdRateQueryOptions({ chainId: 1, tokenAddress: ethAddress }), 3_000],
      [
        getGasInfoOptions({ chainId: 1 }),
        { gasPrice: null, max: [], priority: [], basePlusPriority: [30_000_000_000] },
      ],
    ],
  },
}

export const Disabled: Story = {
  args: {
    isExpanded: true,
    queries: fromEntries(
      RouteProviders.map(router => [
        router,
        { ...q({ data: null, isLoading: false, error: null }), isFetching: false, enabled: false },
      ]),
    ),
  },
}

export const Fetching: Story = { args: { isExpanded: true, isFetching: true } }

export const Loading: Story = { args: { isLoading: true } }
