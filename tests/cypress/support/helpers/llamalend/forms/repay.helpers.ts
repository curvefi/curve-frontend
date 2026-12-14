import { getAddress } from 'viem'
import { checkSwapDetails, waitForRoutesLoaded } from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import { notFalsy } from '@primitives/objects.utils'
import { checkDebt, checkEstimatedTxCost, type DebtCheck, getActionValue, touchInput } from '../action-info.helpers'
import { type FormScenario, getScenarioTimeout, type SubmitScenario } from '../scenario/types'
import { submitLoanForm } from './loan-form.helpers'

const getRepayInput = () => cy.get('[data-testid^="repay-input-"] input[type="text"]', TIMEOUTS['ui.render']).first()

export function selectRepayToken({
  symbol,
  tokenAddress,
  hasRepayTokenDropdown,
}: {
  symbol: string
  tokenAddress: string
  hasRepayTokenDropdown: boolean
}) {
  const tokenIconTestId = `token-icon-${getAddress(tokenAddress)}`
  if (!hasRepayTokenDropdown) {
    return cy.get(`[data-testid="${tokenIconTestId}"]`, TIMEOUTS['ui.render']).should('be.visible')
  }
  cy.get('[data-testid^="repay-input-"] [aria-haspopup="listbox"]', TIMEOUTS['ui.interaction']).click()
  cy.get(`[data-testid="token-option-${tokenAddress.toLowerCase()}"]`, TIMEOUTS['ui.render'])
    .filter(`:has([data-testid="${tokenIconTestId}"])`)
    .should('have.length', 1)
    .click()
  cy.get(`[data-testid="${tokenIconTestId}"]`, TIMEOUTS['ui.render']).should('be.visible')
  cy.get('[data-testid^="repay-input-"]', TIMEOUTS['ui.render'])
    .contains(symbol, { matchCase: false }) // llamalend.js lowercases the mint symbols it reads from the API
    .should('be.visible')
}

export function writeRepayLoanForm(
  scenario: FormScenario,
  { amount, waitForRoutes }: { amount: Decimal | 'max'; waitForRoutes?: boolean },
) {
  getRepayInput().clear()
  if (amount === 'max') {
    // the chips only show on hover
    cy.get(
      '[data-testid^="repay-input-"] [data-testid="input-chip-100%"]',
      TIMEOUTS[getScenarioTimeout(scenario, 'balances')],
    ).click({ force: true })
  } else {
    getRepayInput().type(amount)
  }
  if (waitForRoutes) waitForRoutesLoaded(scenario, 'repay-submit-button')
}

export const touchRepayLoanForm = () => touchInput(getRepayInput)

export function checkRepayDetailsLoaded(
  scenario: FormScenario,
  {
    leverageEnabled,
    debt,
    isPriceChanged = true,
    closesPosition = false,
    hasPriceImpact = true,
  }: {
    debt: DebtCheck
    leverageEnabled?: boolean
    isPriceChanged?: boolean
    closesPosition?: boolean
    hasPriceImpact?: boolean
  },
) {
  const category = getScenarioTimeout(scenario, 'simulation')
  cy.get('[data-testid="borrow-leverage-info-list"]', TIMEOUTS['ui.render']).should(
    leverageEnabled ? 'be.visible' : 'not.exist',
  )
  cy.get('[data-testid="loan-action-settings"]', TIMEOUTS['ui.render']).should(
    leverageEnabled ? 'be.visible' : 'not.be.visible',
  )
  // a closed position has no price range left
  if (!closesPosition) {
    getActionValue('borrow-price-range', category, ...notFalsy(!isPriceChanged && 'previous')).should(
      'match',
      /(\d(\.\d+)?) - (\d(\.\d+)?)/,
    )
  }
  getActionValue('borrow-apr', category).should('include', '%')
  checkEstimatedTxCost({ hasValue: scenario.hasApi && scenario.controllerApproved !== false, category })
  // without collateral left, a closed position has no loan-to-value either
  checkDebt(scenario, debt, { checkLoanToValue: scenario.hasApi && !closesPosition })
  if (leverageEnabled) checkSwapDetails(scenario, { hasPriceImpact })
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
}

export const submitRepayForm = (scenario: SubmitScenario) =>
  submitLoanForm(scenario, {
    form: 'repay',
    message: 'Loan repaid!',
    approvalMessage: 'Approved repayment',
    approveDelegation: scenario.controllerApproved === false,
  })
