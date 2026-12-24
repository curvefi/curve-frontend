import { mockLendingSnapshots, mockMerklCampaigns } from '@cy/support/helpers/lending-mocks'
import {
  shouldLoadLendBorrowDetails,
  shouldLoadLendVaultDetails,
} from '@cy/support/helpers/llamalend/market-details.helpers'
import { blockUnmockedApis } from '@cy/support/helpers/llamalend/market-list-mocks'
import { getMarketPath, getTestMarket, getVaultPath } from '@cy/support/helpers/llamalend/markets.utils'
import { mockLlamalendChartApis } from '@cy/support/helpers/llamalend/scenario/mocked/llamalend-chart.mocks'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { oneViewport } from '@cy/support/ui'

const LEND_MARKET = getTestMarket('0x3cD4d86a2c65e57ce4b4121b67E2D2224BA41bbe') // sfrxUSD • crvUSD
const [WIDTH, HEIGHT, BREAKPOINT] = oneViewport()

describe('Lend app', () => {
  beforeEach(() => {
    mockLendingSnapshots('ethereum')
    mockMerklCampaigns()
    mockLlamalendChartApis()
    cy.viewport(WIDTH, HEIGHT)
  })

  it('should open', () => {
    cy.visit('/lend/?foo=derp')
    cy.location('pathname', TIMEOUTS['ui.navigation']).should('match', /^\/llamalend\/ethereum\/markets\/?$/)
    cy.location('search').should('equal', '?foo=derp')
  })

  it('should redirect from the old nested URL', () => {
    cy.visit('/lend/ethereum/disclaimer?tab=lend')
    cy.url(TIMEOUTS['ui.navigation']).should(
      'match',
      /http:\/\/localhost:\d+\/lend\/ethereum\/legal\/?\?tab=disclaimers$/,
    )
    cy.title().should('equal', 'Legal - Curve')
  })

  describe('lend market details', () => {
    const url = getMarketPath(LEND_MARKET)
    it('with a wallet', () => {
      cy.visit(url)
      shouldLoadLendBorrowDetails({ breakpoint: BREAKPOINT, hasWallet: true })
    })
    it('without a wallet', () => {
      cy.visitWithoutTestConnector(url)
      shouldLoadLendBorrowDetails({ breakpoint: BREAKPOINT, hasWallet: false })
    })
    it('when API is offline', () => {
      blockUnmockedApis()
      cy.visit(url)
      shouldLoadLendBorrowDetails({ breakpoint: BREAKPOINT, hasWallet: true, hasApi: false })
    })
  })

  describe('vault market details', () => {
    const url = getVaultPath(LEND_MARKET)
    it('with a wallet', () => {
      cy.visit(url)
      shouldLoadLendVaultDetails({ breakpoint: BREAKPOINT, hasWallet: true })
    })
    it('without a wallet', () => {
      cy.visitWithoutTestConnector(url)
      shouldLoadLendVaultDetails({ breakpoint: BREAKPOINT, hasWallet: false })
    })
    it('when API is offline', () => {
      blockUnmockedApis()
      cy.visit(url)
      shouldLoadLendVaultDetails({ breakpoint: BREAKPOINT, hasWallet: true, hasApi: false })
    })
  })
})
