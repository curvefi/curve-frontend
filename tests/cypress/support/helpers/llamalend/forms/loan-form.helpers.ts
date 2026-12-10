import { submitAndExpectToast } from '@cy/support/helpers/toast.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { notFalsy } from '@primitives/objects.utils'
import { getWalletTimeout, type SubmitScenario } from '../scenario/types'

export function submitLoanForm(
  scenario: SubmitScenario,
  {
    form,
    message,
    approvalMessage,
    approveDelegation = false,
  }: { form: string; message: string; approvalMessage?: string; approveDelegation?: boolean },
) {
  submitAndExpectToast(
    () => {
      cy.get(`[data-testid="${form}-submit-button"]`).click(TIMEOUTS['ui.interaction'])
      if (approveDelegation) {
        cy.get('[data-testid="leverage-delegation-modal"]').should('be.visible')
        cy.get('[data-testid="leverage-delegation-approve"]').click()
      }
    },
    { message, approvalMessage: notFalsy(approveDelegation && 'Approved leverage delegation', approvalMessage) },
    getWalletTimeout(scenario, 'submit'),
  )
  return cy.get('[data-testid="loan-form-errors"]').should('not.exist')
}

/** Enabled once the debounced inputs apply, so the details checked after it are for the typed values */
export const checkLoanSubmitButton = (form: string, buttonText: string) =>
  cy.get(`[data-testid="${form}-submit-button"]`).should('be.enabled').and('have.text', buttonText)

/** The form shows the route error and keeps the submit disabled, like for a route whose calldata is over the zap limit */
export const checkRouteBlocked = (form: string) => {
  cy.wait('@routerRoutes', TIMEOUTS['mock.router.routes'])
  cy.get('[data-testid="loan-form-error-routeId"]').should('be.visible')
  cy.get(`[data-testid="${form}-submit-button"]`).should('be.disabled')
}
