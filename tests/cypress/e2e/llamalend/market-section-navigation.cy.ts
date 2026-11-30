import { getMarketSections } from '@/llamalend/widgets/market-section-nav/getMarketSections'
import { MarketSectionId } from '@/llamalend/widgets/market-section-nav/types'
import { oneOf } from '@cy/support/generators'
import { mockLendingSnapshots, mockMerklCampaigns } from '@cy/support/helpers/lending-mocks'
import { getMarketPath, getTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { mockLlamalendChartApis } from '@cy/support/helpers/llamalend/mocks/llamalend-chart.mocks'
import { clickTab } from '@cy/support/helpers/tabs'
import type { AppRoute } from '@cy/support/routes'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { oneViewport, SUBPIXEL_TOLERANCE } from '@cy/support/ui'
import { lendPages } from '@evm-ui/shared/routes'
import { MarketRateType } from '@evm-ui/types/market'
import { requireBlockchainId } from '@evm-ui/utils'

const NAV_ID = 'detail-page-section-nav'
const NAV = `[data-testid="${NAV_ID}"]`
const LEND_MARKET = getTestMarket('one-way-market-41')
const [WIDTH, HEIGHT, BREAKPOINT] = oneViewport()
const PAGE = oneOf(
  ...([
    { label: 'Mint', path: getMarketPath(getTestMarket('wbtc')), rateType: MarketRateType.Borrow },
    { label: 'Lending borrow', path: getMarketPath(LEND_MARKET), rateType: MarketRateType.Borrow },
    {
      label: 'Supply',
      path: lendPages.vault({
        blockchainId: requireBlockchainId(LEND_MARKET.chainId),
        marketId: LEND_MARKET.controller,
      }) as AppRoute,
      rateType: MarketRateType.Supply,
    },
  ] satisfies { label: string; path: AppRoute; rateType: MarketRateType }[]),
)

const headerBottom = (document: Document) =>
  document.querySelector('[data-testid="desktop-main-nav"], [data-testid="mobile-main-bar"]')!.getBoundingClientRect()
    .bottom

/** Check that the section's beginning is visible below the navigation, even at the document's scroll limit. */
const assertSectionReached = (section: MarketSectionId) =>
  cy.window().then(win =>
    cy
      .get(`#${section}`, TIMEOUTS['ui.render'])
      .its(0)
      .invoke(TIMEOUTS['ui.render'], 'getBoundingClientRect')
      .should(({ top }) => {
        const obstruction = Math.max(
          headerBottom(win.document),
          BREAKPOINT === 'mobile' ? 0 : win.document.querySelector(NAV)!.getBoundingClientRect().bottom,
        )

        expect(win.scrollY, `${section}: page scrolled`).to.be.greaterThan(0)
        expect(top, `${section}: below navigation`).to.be.at.least(obstruction - SUBPIXEL_TOLERANCE)
        expect(top, `${section}: inside viewport`).to.be.lessThan(win.innerHeight)
      }),
  )

describe(`${PAGE.label} section navigation (${BREAKPOINT}, ${WIDTH}x${HEIGHT})`, () => {
  const sections = getMarketSections({ rateType: PAGE.rateType }).map(({ value }) => value)
  const selectedSection = oneOf(...sections)

  const visit = (hash = '') => {
    cy.visitWithoutTestConnector(`${PAGE.path}${hash}`)
    cy.get(NAV, TIMEOUTS['ui.render']).should('be.visible')
    sections.forEach(section => {
      cy.get(`#${section}`, TIMEOUTS['ui.render']).should('exist')
    })
    cy.get('[data-testid="no-position-disconnected"]', TIMEOUTS['ui.render']).should('exist')
    // Loading tables can change section positions when their rows arrive.
    cy.get('[data-testid^="data-table-loading-"]', TIMEOUTS['prices.activity']).should('not.exist')
  }

  beforeEach(() => {
    mockLendingSnapshots('ethereum')
    mockMerklCampaigns()
    mockLlamalendChartApis()
    cy.viewport(WIDTH, HEIGHT)
  })

  it('each button scrolls to its section', () => {
    visit()
    // Reverse the order so the initial section is clicked last, after navigating away from it.
    const orderedSections = sections.toReversed()
    orderedSections.forEach(section => {
      cy.log(`Navigate to ${section}`)
      // Mobile navigation scrolls off-screen; sticky desktop/tablet tabs need no automatic scrolling.
      clickTab(NAV_ID, section, TIMEOUTS['ui.render'], { scrollBehavior: BREAKPOINT === 'mobile' ? 'center' : false })
      cy.location('hash', TIMEOUTS['ui.navigation']).should('equal', `#${section}`)
      assertSectionReached(section)
    })
  })

  /**
   * Async layout shifts can move the viewport after the initial hash scroll, letting the scroll spy select another
   * section. Retry once because this timing-dependent failure has only occurred in CI.
   * */
  it(`initial URL scrolls to ${selectedSection}`, { retries: 1 }, () => {
    visit(`#${selectedSection}`)
    assertSectionReached(selectedSection)
    cy.location('hash').should('equal', `#${selectedSection}`)
  })

  it(`scrolling updates the URL to ${selectedSection}`, () => {
    visit()
    cy.location('hash').should('not.equal', `#${selectedSection}`)
    cy.get(`#${selectedSection}`).its(0).invoke('scrollIntoView')
    cy.location('hash', TIMEOUTS['ui.navigation']).should('equal', `#${selectedSection}`)
  })
})
