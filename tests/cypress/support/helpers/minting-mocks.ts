export const mockMintMarkets = () =>
  cy.intercept('https://prices.curve.finance/v1/crvusd/markets', { fixture: 'minting-markets.json' })

export const mockScrvUsdStatistics = () =>
  cy.intercept('https://prices.curve.finance/v1/crvusd/savings/statistics', {
    body: { last_updated: '2026-01-01T00:00:00', last_updated_block: 24000000, proj_apy: 7.5, supply: 18000000 },
  })

export const mockMintSnapshots = ({ limit = 7 }: { limit?: number } = {}) =>
  cy.intercept(`https://prices.curve.finance/v1/crvusd/markets/*/*/snapshots?agg=day*limit=${limit}`, {
    fixture: 'minting-snapshots.json',
  })
