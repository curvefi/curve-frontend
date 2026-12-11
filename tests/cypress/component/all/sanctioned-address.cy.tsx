import { ComponentTestWrapper } from '@cy/support/helpers/ComponentTestWrapper'
import { PageLayout } from '@ui/features/layout/PageLayout'

describe('PageLayout', () => {
  // Skipped as the full block as been disabled while we investigate a more surgical approach.
  it.skip('shows an error page for a sanctioned wallet', () => {
    const address = '0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48'
    cy.intercept('GET', 'https://prices.curve.finance/v1/general/sanctioned_addresses', [address.toLowerCase()])
    cy.mount(
      <ComponentTestWrapper>
        <PageLayout userAddress={address} header={null} footer={null} connectModal={null}>
          <div data-testid="page-content">App content</div>
        </PageLayout>
      </ComponentTestWrapper>,
    )
    cy.get('[data-testid="error-title"]').should('have.text', 'Access restricted')
    cy.get('[data-testid="page-content"]').should('not.exist')
  })
})
