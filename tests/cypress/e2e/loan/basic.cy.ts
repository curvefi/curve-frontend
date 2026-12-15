import { mockMerklCampaigns } from '@cy/support/helpers/lending-mocks'
import { shouldLoadMintBorrowDetails } from '@cy/support/helpers/llamalend/market-details.helpers'
import { blockUnmockedApis } from '@cy/support/helpers/llamalend/market-list-mocks'
import { getMarketPath, getTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { mockLlamalendChartApis } from '@cy/support/helpers/llamalend/scenario/mocked/llamalend-chart.mocks'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { oneViewport } from '@cy/support/ui'

const MINT_MARKET = getTestMarket('0x4e59541306910aD6dC1daC0AC9dFB29bD9F15c67') // WBTC - crvUSD

const [WIDTH, HEIGHT, BREAKPOINT] = oneViewport()

describe('Mint app', () => {
  beforeEach(() => {
    mockMerklCampaigns()
    mockLlamalendChartApis()
    cy.viewport(WIDTH, HEIGHT)
  })

  it('should open', () => {
    cy.visit('/crvusd')
    cy.title(TIMEOUTS['ui.navigation']).should('include', 'Markets')
  })

  describe('lend market details', () => {
    const url = getMarketPath(MINT_MARKET)
    it('with a wallet', () => {
      cy.visit(url)
      shouldLoadMintBorrowDetails({ breakpoint: BREAKPOINT, hasWallet: true })
    })
    it('without a wallet', () => {
      cy.visitWithoutTestConnector(url)
      shouldLoadMintBorrowDetails({ breakpoint: BREAKPOINT, hasWallet: false })
    })
    it('when API is offline', () => {
      blockUnmockedApis()
      cy.visit(url)
      shouldLoadMintBorrowDetails({ breakpoint: BREAKPOINT, hasWallet: true, hasApi: false })
    })
  })
})
