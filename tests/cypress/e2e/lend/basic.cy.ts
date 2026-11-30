import { mockLendingSnapshots, mockMerklCampaigns } from '@cy/support/helpers/lending-mocks'
import {
  shouldLoadLendBorrowDetails,
  shouldLoadLendVaultDetails,
} from '@cy/support/helpers/llamalend/market-details.helpers'
import { blockUnmockedApis } from '@cy/support/helpers/llamalend/market-list-mocks'
import { getMarketPath, getTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { mockLlamalendChartApis } from '@cy/support/helpers/llamalend/mocks/llamalend-chart.mocks'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { oneViewport } from '@cy/support/ui'
import { lendPages } from '@evm-ui/shared/routes'
import { requireBlockchainId } from '@evm-ui/utils'

const LEND_MARKET = getTestMarket('one-way-market-12')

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
    const url = lendPages.vault({
      blockchainId: requireBlockchainId(LEND_MARKET.chainId),
      marketId: LEND_MARKET.controller,
    })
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
