/** The form reported its prices. The borrow more step then checks the new debt in the UI */
export const assertLoanCreated = () => cy.get('@onPricesUpdated').should('have.been.called')
