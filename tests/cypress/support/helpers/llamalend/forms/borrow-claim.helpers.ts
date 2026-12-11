import { submitAndExpectToast } from '@cy/support/helpers/toast.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { formatNumber } from '@primitives/number.utils'
import { checkEstimatedTxCost } from '../action-info.helpers'
import { checkClaimTableState } from './supply/claim.helpers'

const getBorrowClaimSubmitButton = () =>
  cy.get('[data-testid="borrow-claim-crv-rewards-submit-button"]', TIMEOUTS['mock.contractRead'])

export function validateBorrowClaimFormState({ crvButtonDisabled }: { crvButtonDisabled: boolean }) {
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
  cy.get('[data-testid="loan-alert-error"]').should('not.exist')
  cy.get('[data-testid="borrow-claim-empty-state"]', TIMEOUTS['mock.contractRead']).should(
    crvButtonDisabled ? 'be.visible' : 'not.exist',
  )
}

export function checkBorrowClaimTableState({ rows, totalNotional }: Parameters<typeof checkClaimTableState>[0]) {
  if (!rows.length) {
    cy.get('[data-testid="data-table-cell-token"]').should('not.exist')
    cy.get('[data-testid="data-table-cell-notional"]').should('not.exist')
    cy.get('[data-testid="rewards-value"]').should('not.exist')
    return
  }

  checkClaimTableState({ rows, totalNotional })
  cy.get('[data-testid="rewards-value"]', TIMEOUTS['mock.contractRead'])
    .should('be.visible')
    .closest('tr')
    .find('td')
    .eq(1)
    .contains(formatNumber(totalNotional, 'usd.notional'))
    .should('be.visible')
}

export function checkBorrowClaimDetailsLoaded({ hasCrvRewards }: { hasCrvRewards: boolean }) {
  cy.get('[data-testid="borrow-claim-action-info-list"]', TIMEOUTS['mock.contractRead']).should(
    hasCrvRewards ? 'be.visible' : 'not.be.visible',
  )
  getBorrowClaimSubmitButton().should(hasCrvRewards ? 'not.be.disabled' : 'be.disabled')
  if (!hasCrvRewards) return

  checkEstimatedTxCost({ name: 'borrow-claim-crv-rewards-estimated-tx-cost', category: 'mock.simulation' })
  cy.get('[data-testid="data-table"]', TIMEOUTS['mock.contractRead']).should('exist')
}

export const submitBorrowClaim = () => {
  submitAndExpectToast(
    () => getBorrowClaimSubmitButton().click(TIMEOUTS['ui.interaction']),
    { message: 'Claimed rewards!' },
    'mock.submit',
  )
  return cy.get('[data-testid="loan-alert-error"]').should('not.exist')
}
