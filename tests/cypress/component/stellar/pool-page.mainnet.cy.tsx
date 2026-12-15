import { STELLAR_CONTRACT_PATTERN } from '@/stellar/features/connect-wallet/address'
import { PoolPage } from '@/stellar/features/pool/PoolPage'
import { StellarPages } from '@/stellar/routes/routes'
import { mockCampaigns } from '@cy/support/helpers/campaign-mocks'
import { DECIMAL_REGEX, getActionValue, getMetricValue } from '@cy/support/helpers/llamalend/action-info.helpers'
import { StellarTestWrapper } from '@cy/support/helpers/stellar/StellarTestWrapper'
import { clickTab } from '@cy/support/helpers/tabs'
import { createComponentTestRouter } from '@cy/support/routes'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { oneViewport } from '@cy/support/ui'
import { RouterProvider } from '@tanstack/react-router'

// Live USDT0 / USDC pool. No wallet or testnet deployment is needed.
const params = { network: 'stellar', pool: 'CDBO7EYIJEORR5OFQ6S7CD53GLJXSQIKKABDIXDPGYRCINOXDHK35NJQ' } as const

const [WIDTH, HEIGHT, BREAKPOINT] = oneViewport()

describe(`Stellar mainnet pool page (${BREAKPOINT}, ${WIDTH}x${HEIGHT})`, () => {
  beforeEach(() => {
    cy.viewport(WIDTH, HEIGHT)
    mockCampaigns()
    cy.mount(
      <StellarTestWrapper>
        <RouterProvider
          router={createComponentTestRouter({
            component: PoolPage,
            path: 'dex/$network/pools/$pool',
            initialEntry: StellarPages.pool(params),
          })}
        />
      </StellarTestWrapper>,
    )
  })

  it('loads live metrics, composition, liquidity density and contract details', () => {
    ;['pool-net-apr', 'pool-tvl', 'pool-volume'].map(metric =>
      getMetricValue(metric, 'prices.pools').should('match', DECIMAL_REGEX),
    )
    cy.get('[data-testid="pool-composition"] [data-testid="data-table-row-0"]', TIMEOUTS['stellar.read']).should(
      'be.visible',
    )
    cy.get('[data-testid="pool-composition"] [data-testid="data-table-row-1"]').should('be.visible')
    cy.get('[data-testid="liquidity-density-plot"]', TIMEOUTS['stellar.read'])
      .should('have.attr', 'role', 'img')
      .find('svg')
      .should('be.visible')
    getActionValue('pool-contract', 'stellar.read').should('match', STELLAR_CONTRACT_PATTERN)
    cy.get('[data-testid="pool-advanced-details"] [data-testid="view-more"]').click()
    ;['pool-amplification', 'pool-virtual-price'].map(parameter =>
      getActionValue(parameter, 'stellar.read').should('match', DECIMAL_REGEX),
    )
  })

  it('renders price and historical APR charts and changes the historical range', () => {
    cy.get('[data-testid="pool-price-chart"] canvas', TIMEOUTS['prices.charts']).should('be.visible')
    cy.get('[data-testid="pool-historical-base-rate-chart"]').as('history')
    cy.get('@history').find('canvas', TIMEOUTS['prices.snapshots']).should('be.visible')
    ;['pool-daily-base-apr', 'pool-weekly-base-apr'].map(metric =>
      getMetricValue(metric, 'prices.pools').should('match', DECIMAL_REGEX),
    )
    cy.get('@history').find('[role="combobox"]').click()
    cy.get('[role="option"][data-value="6M"]').click()
    cy.get('@history').find('input').should('have.value', '6M')
    cy.get('@history').find('canvas', TIMEOUTS['prices.snapshots']).should('be.visible')
  })

  it('loads swaps and liquidity activity without a wallet', () => {
    ;['swaps', 'liquidity'].forEach(tab => {
      clickTab('tab', tab, TIMEOUTS['prices.pools'])
      cy.get('[data-testid="pool-ohlc-and-activity"]').within(() => {
        cy.get(`[data-testid="tab-${tab}"]`).should('have.attr', 'aria-selected', 'true')
        cy.get('[data-testid="data-table"]', TIMEOUTS['prices.activity']).should('be.visible')
        cy.get('[data-testid="error-message"]').should('not.exist')
      })
    })
  })
})
