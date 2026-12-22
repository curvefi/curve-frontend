import { ComponentTestWrapper } from '@cy/support/helpers/ComponentTestWrapper'
import { mockedWagmiConfig } from '@cy/support/helpers/llamalend/test-wagmi.helpers'
import { allViewports } from '@cy/support/ui'
import type { RouteResponse } from '@evm-ui/queries/router-api/types'
import { RouteProviderCard } from '@evm-ui/widgets/RouteProvider/RouteProviderCard'
import type { Decimal } from '@primitives/decimal.utils'
import type { RouteProvider } from '@primitives/router.utils'
import { constQ, q, type QueryProp } from '@ui/features/queries/util'
import { lightTheme } from '@ui/features/themes/themes'

const { design } = lightTheme()

const hexToRgb = (value: string) => {
  const parsed = Number.parseInt(value.replace('#', ''), 16)
  return `rgb(${(parsed >> 16) & 255}, ${(parsed >> 8) & 255}, ${parsed & 255})`
}

const curveRoute: RouteResponse = {
  id: 'curve',
  router: 'curve',
  routerFeePercentage: '0',
  amountIn: ['69424100000000000000'],
  amountOut: ['69424100000000000000'],
  priceImpact: 0.01,
  gas: null,
  createdAt: Date.now(),
  warnings: [],
  route: [
    {
      name: 'Curve',
      tokenIn: ['0x0000000000000000000000000000000000000000'],
      tokenOut: ['0x0000000000000000000000000000000000000000'],
      protocol: 'curve',
      action: 'swap',
      chainId: 1,
    },
  ],
  tx: {
    to: '0x0000000000000000000000000000000000000000',
    data: '0x',
    from: '0x0000000000000000000000000000000000000000',
    value: '0',
  },
}

const mountRouteProviderCard = ({
  isSelected = true,
  enabled = true,
  route = curveRoute,
  isLoading = false,
  usdRate = constQ(1),
  routeProvider = 'curve',
  bestOutputAmount = '69.4241',
  isThirdPartyEnabled = false,
  onSelect = () => undefined,
}: {
  isSelected?: boolean
  enabled?: boolean
  route?: RouteResponse | null
  isLoading?: boolean
  usdRate?: QueryProp<number>
  routeProvider?: RouteProvider
  bestOutputAmount?: Decimal
  isThirdPartyEnabled?: boolean
  onSelect?: (provider: RouteProvider) => void
} = {}) => {
  cy.mount(
    <ComponentTestWrapper config={mockedWagmiConfig}>
      <RouteProviderCard
        query={{ isFetching: false, enabled, ...q<RouteResponse | null>({ error: null, isLoading, data: route }) }}
        chainId={1}
        tokenOut={{ symbol: 'crvUSD', decimals: 18, usdRate }}
        isSelected={isSelected}
        bestOutputAmount={bestOutputAmount}
        routeProvider={routeProvider}
        onSelect={onSelect}
        isThirdPartyEnabled={isThirdPartyEnabled}
      />
    </ComponentTestWrapper>,
  )
}

allViewports().forEach(([width, height, breakpoint]) => {
  describe(`RouteProviderCard (${breakpoint})`, () => {
    beforeEach(() => {
      cy.viewport(width, height)
    })

    it('renders route amount and USD notional', () => {
      mountRouteProviderCard()
      cy.get('[data-testid="route-provider-amount"]').should('have.text', '69.42')
      cy.get('[data-testid="route-provider-usd"]').should('have.text', '~$69.42')
    })

    it('shows the difference to the best route in percent', () => {
      mountRouteProviderCard({
        route: { ...curveRoute, amountOut: ['68324100000000000000'] },
        bestOutputAmount: '69424100000000000000',
      })
      cy.get('[aria-label="Price difference"]').should('have.text', '-1.58%')
    })

    it('masks placeholders while route data is loading', () => {
      mountRouteProviderCard({ route: null, isLoading: true })
      cy.get('[data-testid="route-provider-amount"]').should('have.text', '0.00001').and('not.be.visible')
      cy.get('[data-testid="route-provider-usd"]').should('have.text', '0.001').and('not.be.visible')
      cy.get('.MuiSkeleton-root').should('have.length', 2).and('be.visible')
    })

    it('renders empty amount and no-route USD state without a route', () => {
      mountRouteProviderCard({ route: null })
      cy.get('[data-testid="route-provider-amount"]').should('have.text', '-')
      cy.get('[data-testid="route-provider-usd"]').should('have.text', 'No route available')
    })

    it('masks the USD placeholder while token USD rate is loading', () => {
      mountRouteProviderCard({ usdRate: q<number>({ data: undefined, error: null, isLoading: true }) })
      cy.get('[data-testid="route-provider-amount"]').should('have.text', '69.42').and('be.visible')
      cy.get('[data-testid="route-provider-usd"]').should('have.text', '0.001').and('not.be.visible')
      cy.get('.MuiSkeleton-root').should('have.length', 1).and('be.visible')
    })

    it('renders with the expected card height', () => {
      mountRouteProviderCard()
      cy.get('[data-testid="route-provider-card"]').then(([$card]) => {
        const { height } = $card.getBoundingClientRect()
        expect(height).to.equal(50)
      })
    })

    it('updates background color on hover for selected card', () => {
      mountRouteProviderCard({ isSelected: true })
      cy.get('[data-testid="route-provider-card"]').should(
        'have.css',
        'background-color',
        hexToRgb(design.Layer.TypeAction.Selected),
      )
      cy.get('[data-testid="route-provider-card"]').invoke('addClass', 'cypress-hover')
      cy.get('[data-testid="route-provider-card"]').should(
        'have.css',
        'background-color',
        hexToRgb(design.Layer.TypeAction.Hover),
      )
    })

    it('updates background color on hover for unselected card', () => {
      mountRouteProviderCard({ isSelected: false })
      cy.get('[data-testid="route-provider-card"]').should(
        'have.css',
        'background-color',
        hexToRgb(design.Layer[1].Fill),
      )
      cy.get('[data-testid="route-provider-card"]').invoke('addClass', 'cypress-hover')
      cy.get('[data-testid="route-provider-card"]').should(
        'have.css',
        'background-color',
        hexToRgb(design.Layer.TypeAction.Hover),
      )
    })

    it('renders disabled state when route provider is unavailable', () => {
      mountRouteProviderCard({ enabled: false })
      cy.get('[data-testid="route-provider-rows"]')
        .should('have.css', 'opacity', '0.5')
        .and('have.css', 'pointer-events', 'none')
        .and('have.css', 'cursor', 'not-allowed')
    })

    it('mutes third-party routes until the user opts in, but keeps showing the quote', () => {
      const onSelect = cy.stub().as('onSelect')
      mountRouteProviderCard({ routeProvider: 'enso', isSelected: false, onSelect })
      cy.get('[data-testid="route-provider-third-party-tag"]').should('be.visible')
      cy.get('[data-testid="route-provider-rows"]').should('have.css', 'opacity', '0.5')
      cy.get('[data-testid="route-provider-amount"]').should('have.text', '69.42')
      cy.get('[data-testid="route-provider-card"]').click({ force: true })
      cy.get('@onSelect').should('not.have.been.called')
    })

    it('selects third-party routes after the user opts in', () => {
      const onSelect = cy.stub().as('onSelect')
      mountRouteProviderCard({ routeProvider: 'enso', isSelected: false, isThirdPartyEnabled: true, onSelect })
      cy.get('[data-testid="route-provider-rows"]').should('have.css', 'opacity', '1')
      cy.get('[data-testid="route-provider-card"]').click()
      cy.get('@onSelect').should('have.been.calledOnceWith', 'enso')
    })
  })
})
