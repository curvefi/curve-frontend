import { LoanPreset } from '@/llamalend/constants'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import {
  checkEstimatedTxCost,
  DECIMAL_RANGE_REGEX,
  DECIMAL_REGEX,
  getActionInfo,
  getActionValue,
} from '../action-info.helpers'
import { type FormScenario, getScenarioTimeout, type SubmitScenario } from '../scenario/types'
import { submitLoanForm } from './loan-form.helpers'

/**
 * Check all loan detail values are loaded and valid.
 * The action info list is expected to be opened before calling this function.
 */
export function checkLoanDetailsLoaded(
  scenario: FormScenario,
  {
    leverageEnabled,
    expectError,
    controllerApproved = true,
  }: { leverageEnabled: boolean; expectError?: string; controllerApproved?: boolean },
) {
  const category = getScenarioTimeout(scenario, 'simulation')
  getActionValue('borrow-price-range', category).should('match', DECIMAL_RANGE_REGEX)
  getActionValue('borrow-apr', category).should('include', '%')
  getActionValue('borrow-apr', category, 'previous').should('include', '%')
  getActionValue('borrow-ltv', category).should('include', '%')
  getActionValue('borrow-ltv', category, 'previous').should('include', '%')
  checkEstimatedTxCost({ hasValue: scenario.hasApi && !expectError && controllerApproved, category })

  if (leverageEnabled) {
    cy.get('[data-testid="loan-action-settings"]').within(() => {
      getActionValue('borrow-price-impact', category).should('include', '%')
      cy.get('[data-testid="borrow-slippage"]').should('be.visible')
      getActionValue('borrow-slippage', 'ui.render').should('include', '%')
    })
  }

  if (expectError) {
    cy.get('[data-testid="helper-message-error"]').contains(expectError)
  } else {
    cy.get('[data-testid="loan-form-errors"]').should('not.exist')
  }
}

const getBorrowInput = () => cy.get('[data-testid="borrow-debt-input"] input[type="text"]')
const getCollateralInput = () => cy.get('[data-testid="borrow-collateral-input"] input[type="text"]')
const getMaxBorrowBalance = (options?: { timeout?: number }) =>
  cy.get('[data-testid="borrow-set-debt-to-max"] [data-testid="balance-value"]', options)

export const checkLeverageCheckbox = ({
  leverageEnabled,
  hasLeverage,
}: {
  leverageEnabled: boolean
  hasLeverage: boolean
}) => {
  if (hasLeverage) {
    cy.get('[data-testid="leverage-checkbox"]').should('be.visible')
    cy.get('[data-testid="leverage-checkbox"] input').should(leverageEnabled ? 'be.checked' : 'not.be.checked')
    if (!leverageEnabled) cy.get('[data-testid="loan-action-settings"]').should('not.be.visible')
  } else {
    cy.get('[data-testid="leverage-checkbox"]').should('not.exist')
  }
}

export const waitForRoutesLoaded = (scenario: FormScenario, submitButtonTestId: string) => {
  cy.get('[data-testid="loan-action-settings"] [data-testid="route-provider-accordion"]').click()
  cy.wait('@routerRoutes', TIMEOUTS['mock.router.routes'])
  cy.get('[data-testid="refresh-button"]').should('be.enabled')
  cy.get(`[data-testid="${submitButtonTestId}"]`, TIMEOUTS[getScenarioTimeout(scenario, 'simulation')]).should(
    'be.enabled',
  )
}

export const toggleLeverage = () => cy.get('[data-testid="leverage-checkbox"]').click(TIMEOUTS['ui.interaction'])

/**
 * Fill in the create loan form. Assumes the form is already opened.
 */
export function writeCreateLoanForm(
  scenario: FormScenario,
  {
    collateral,
    borrow,
    leverageEnabled,
    hasLeverage,
    waitForRoutes,
  }: { collateral: Decimal; borrow: Decimal; leverageEnabled: boolean; hasLeverage: boolean; waitForRoutes?: boolean },
) {
  const contractReadCategory = getScenarioTimeout(scenario, 'contractRead')
  cy.get('[data-testid="borrow-debt-input"]', TIMEOUTS['ui.render']).should('be.visible')
  cy.get(
    '[data-testid="borrow-collateral-input"] [data-testid="balance-value"]',
    TIMEOUTS[getScenarioTimeout(scenario, 'balances')],
  ).should('be.visible')
  getCollateralInput().type(collateral)
  getCollateralInput().blur()
  getMaxBorrowBalance(TIMEOUTS[contractReadCategory]).should('be.visible')
  getActionInfo('borrow-health', 'ui.render').should('have.text', '-')
  getBorrowInput().type(borrow)
  getBorrowInput().blur()
  getActionValue('borrow-health', contractReadCategory).should('match', DECIMAL_REGEX)
  if (leverageEnabled) toggleLeverage()
  checkLeverageCheckbox({ leverageEnabled, hasLeverage })
  if (waitForRoutes) waitForRoutesLoaded(scenario, 'create-loan-submit-button')
}

/**
 * Test the loan range slider by selecting max ltv and max borrow presets, checking for errors, and clearing them.
 */
export const checkLoanRangeSlider = (scenario: FormScenario) => {
  getMaxBorrowBalance().then($el => {
    const safeMax = $el.attr('data-value')
    cy.get(`[data-testid="loan-preset-${LoanPreset.MaxLtv}"]`).click()
    getBorrowInput().should('not.have.attr', 'data-value', safeMax)
    getMaxBorrowBalance().should('not.have.attr', 'data-value', safeMax)
    getMaxBorrowBalance(TIMEOUTS[getScenarioTimeout(scenario, 'simulation')]).click()
    cy.get(`[data-testid="loan-preset-${LoanPreset.Safe}"]`).click({ force: true }) // force, tooltip sometimes covers part of it
    getMaxBorrowBalance().should('have.attr', 'data-value', safeMax)
    getBorrowInput().should('have.attr', 'data-value', safeMax)
  })
}

/**
 * Submit the create loan form and wait for the button to be re-enabled.
 */
export const submitCreateLoanForm = (
  scenario: SubmitScenario,
  { controllerApproved = true }: { controllerApproved?: boolean } = {},
) =>
  submitLoanForm(scenario, {
    form: 'create-loan',
    message: 'Loan created',
    approvalMessage: 'Approved loan creation',
    approveDelegation: !controllerApproved,
  })
