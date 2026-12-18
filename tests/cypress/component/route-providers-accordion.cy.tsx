import { useState } from 'react'
import { ComponentTestWrapper } from '@cy/support/helpers/ComponentTestWrapper'
import { mockedWagmiConfig } from '@cy/support/helpers/llamalend/test-wagmi.helpers'
import type { RouteQueries } from '@evm-ui/queries/router-api/types'
import { mockRouteQueries, mockRoutes, mockThirdPartyRoutes } from '@evm-ui/widgets/RouteProvider/route.mock'
import { RouteProvidersAccordion } from '@evm-ui/widgets/RouteProvider/RouteProvidersAccordion'
import { RouteProviders, type RouteProvider } from '@primitives/router.utils'
import { constQ } from '@ui/features/queries/util'

/** 0x returns more than the selected Curve route */
const betterThirdPartyQueries = mockRouteQueries(
  mockRoutes.map(route => (route.router === '0x' ? { ...route, amountOut: ['69514200000000000000'] } : route)),
)

const mountAccordion = ({
  queries = betterThirdPartyQueries,
  selectedRouter = 'curve',
  isThirdPartyEnabled = false,
  onThirdPartyChange = () => undefined,
}: {
  queries?: RouteQueries
  selectedRouter?: RouteProvider
  isThirdPartyEnabled?: boolean
  onThirdPartyChange?: (enabled: boolean) => void
} = {}) => {
  const Accordion = () => {
    const [isExpanded, setIsExpanded] = useState(false)
    return (
      <RouteProvidersAccordion
        queries={queries}
        enabled
        selectedRoute={queries[selectedRouter].data ?? undefined}
        selectedRouter={selectedRouter}
        onChange={() => undefined}
        tokenOut={{ symbol: 'crvUSD', decimals: 18, usdRate: constQ(1) }}
        isExpanded={isExpanded}
        onToggle={() => setIsExpanded(expanded => !expanded)}
        onRefresh={() => undefined}
        chainId={1}
        providers={RouteProviders}
        thirdPartyRoutes={{ ...mockThirdPartyRoutes, isEnabled: isThirdPartyEnabled, onChange: onThirdPartyChange }}
      />
    )
  }
  cy.mount(
    <ComponentTestWrapper config={mockedWagmiConfig}>
      <Accordion />
    </ComponentTestWrapper>,
  )
}

describe('RouteProvidersAccordion third-party routes', () => {
  it('hints at a better third-party route instead of the badge, and Review opens the list', () => {
    mountAccordion()
    cy.get('[data-testid="third-party-routes-hint"]').should(
      'contain.text',
      '0x returns 0.09 crvUSD more (+0.13%). Needs your approval.',
    )
    cy.get('[data-testid="route-provider-accordion"] [aria-label="Best price"]:visible').should('not.exist')
    cy.get('[data-testid="third-party-routes-review"]').click()
    cy.get('[data-testid="route-provider-card"]').should('have.length', RouteProviders.length)
    cy.get('[data-testid="third-party-routes-hint"]').should('not.exist')
  })

  it('hides the hint while a third-party quote is loading', () => {
    mountAccordion({
      queries: { ...betterThirdPartyQueries, enso: { ...betterThirdPartyQueries.enso, isLoading: true } },
    })
    cy.get('[data-testid="route-provider-accordion"]').should('contain.text', 'Curve')
    cy.get('[data-testid="third-party-routes-hint"]').should('not.exist')
  })

  it('ignores quotes of disabled providers', () => {
    mountAccordion({
      queries: { ...betterThirdPartyQueries, '0x': { ...betterThirdPartyQueries['0x'], enabled: false } },
    })
    cy.get('[data-testid="route-provider-accordion"] [aria-label="Best price"]').should('be.visible')
    cy.get('[data-testid="third-party-routes-hint"]').should('not.exist')
  })

  it('hides the hint once third-party routes are on', () => {
    mountAccordion({ isThirdPartyEnabled: true })
    cy.get('[data-testid="route-provider-accordion"]').should('contain.text', 'Curve')
    cy.get('[data-testid="third-party-routes-hint"]').should('not.exist')
  })

  it('asks for consent before enabling third-party routes', () => {
    const onThirdPartyChange = cy.stub().as('onThirdPartyChange')
    mountAccordion({ onThirdPartyChange })
    cy.get('[data-testid="third-party-routes-review"]').click()
    cy.get('[data-testid="third-party-routes-checkbox"]').click()
    cy.get('[data-testid="third-party-routes-modal"]').should('contain.text', 'Enable routes from Enso and 0x?')
    cy.get('[data-testid="third-party-routes-cancel"]').click()
    cy.get('[data-testid="third-party-routes-modal"]').should('not.exist')
    cy.get('[data-testid="third-party-routes-checkbox"] input').should('not.be.checked')
    cy.get('@onThirdPartyChange').should('not.have.been.called')

    cy.get('[data-testid="third-party-routes-checkbox"]').click()
    cy.get('[data-testid="third-party-routes-allow"]').click()
    cy.get('@onThirdPartyChange').should('have.been.calledOnceWith', true)
  })

  it('switches third-party routes off without confirmation', () => {
    const onThirdPartyChange = cy.stub().as('onThirdPartyChange')
    mountAccordion({ isThirdPartyEnabled: true, onThirdPartyChange })
    cy.contains('Route provider').click()
    cy.get('[data-testid="third-party-routes-switch"]').click()
    cy.get('[data-testid="third-party-routes-modal"]').should('not.exist')
    cy.get('@onThirdPartyChange').should('have.been.calledOnceWith', false)
  })

  it('tags a selected third-party route in the closed row', () => {
    mountAccordion({ selectedRouter: 'enso', isThirdPartyEnabled: true })
    cy.get('[data-testid="route-provider-third-party-tag"]').should('be.visible')
    cy.get('[data-testid="third-party-routes-selected-note"]').should('have.text', 'Swap runs through Enso, not Curve.')
  })
})
