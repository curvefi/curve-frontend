import type { HttpRequestInterceptor } from 'cypress/types/net-stubbing'
import { LEND_CHAINS, MINT_CHAINS } from '@curvefi/prices-api'
import {
  createLendingVaultChainsResponse,
  mockLendingSnapshots,
  mockLendingVaults,
  mockMerklCampaigns,
} from '@cy/support/helpers/lending-mocks'
import { mockLlamalendChartApis } from '@cy/support/helpers/llamalend/scenario/mocked/llamalend-chart.mocks'
import { UnexpectedApiRequest } from '@cy/support/ui'
import { mockMintMarkets, mockMintSnapshots, mockScrvUsdStatistics } from '../minting-mocks'
import { mockTokenPrices } from '../tokens'

/**
 * To make sure our tests do not depend on real APIs, we just block them.
 */
export const blockUnmockedApis = (onUnexpectedRequest: HttpRequestInterceptor = UnexpectedApiRequest) => {
  ;[
    'api-core.curve.finance',
    'api.coingecko.com',
    'api.curve.finance',
    'api.merkl.xyz',
    'api2.curve.finance',
    'prices.curve.finance',
    'api.testnet.stellarindex.io',
  ].forEach(hostname => void cy.intercept({ hostname }, onUnexpectedRequest))
  cy.intercept({ pathname: '/api/merkl/**' }, onUnexpectedRequest)
}

/** The cypress-wagmi-test-connector generates a fresh address at runtime, so we have to mock by pattern. */
const mockEmptyMarketUserData = () =>
  [
    ...LEND_CHAINS.map(chain => new RegExp(`/v1/lending/users/${chain}/0x[a-fA-F0-9]{40}$`)),
    ...LEND_CHAINS.map(chain => new RegExp(`/v1/lending/users/lending_positions/${chain}/0x[a-fA-F0-9]{40}$`)),
    ...MINT_CHAINS.map(chain => new RegExp(`/v1/crvusd/users/${chain}/0x[a-fA-F0-9]{40}$`)),
  ].forEach(
    pathname =>
      void cy.intercept({ method: 'GET', pathname }, req =>
        req.reply({
          body: {
            // eslint-disable-next-line local/no-mutable-array-methods -- Existing violation before creating this rule.
            user: new URL(req.url).pathname.split('/').pop(),
            markets: [],
            page: 1,
            per_page: 100,
            count: 0,
          },
        }),
      ),
  )

/** Mocks the empty response for the bad debt endpoints. */
const mockEmptyMarketBadDebt = () =>
  ['/v1/crvusd/liquidations/bad_debt', '/v1/lending/liquidations/bad_debt'].map(pathname =>
    cy.intercept({ method: 'GET', pathname, query: { fetch_on_chain: 'true' } }, { body: { data: [] } }),
  )

/** Empty collateral history, optionally limited to post-transaction refresh requests. */
export const mockCollateralEvents = (newTxOnly = false) => {
  cy.intercept(
    {
      method: 'GET',
      pathname: /^\/v1\/(crvusd|lending)\/collateral_events\/.+/,
      ...(newTxOnly && { query: { new_tx: /.+/ } }),
    },
    req => {
      const [, , endpoint, , chain, controller, user] = new URL(req.url).pathname.split('/')
      const body = {
        new_tx_imported: true,
        chain,
        controller,
        user,
        total_deposit: 0,
        total_deposit_from_user: 0,
        total_borrowed: 0,
        total_deposit_precise: '0',
        total_borrowed_precise: '0',
        total_deposit_from_user_precise: '0',
        total_deposit_from_user_usd_value: 0,
        total_deposit_usd_value: 0,
        ...(endpoint === 'lending' && { total_borrowed_usd_value: 0 }),
        count: 0,
        pagination: null,
        page: null,
        current_collateral_price: null,
        current_borrowed_price: null,
        data: [],
      }
      req.reply({ body })
    },
  )
}

/** Fork transactions do not exist in the backend, so report them as imported. */
export const mockNewTxCollateralEvents = () => mockCollateralEvents(true)

export function setupLlamalendListMocks(vaultData = createLendingVaultChainsResponse()) {
  blockUnmockedApis()
  mockEmptyMarketUserData()
  mockEmptyMarketBadDebt()
  mockLlamalendChartApis()
  mockTokenPrices()
  const lendingVaults = mockLendingVaults(vaultData)
  mockLendingSnapshots().as('lend-snapshots')
  mockMintMarkets()
  mockMintSnapshots()
  mockScrvUsdStatistics()
  mockMerklCampaigns()
  return { vaultData, lendingVaults }
}
