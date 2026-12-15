import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import {
  checkDebt,
  checkEstimatedTxCost,
  type DebtCheck,
  DECIMAL_RANGE_REGEX,
  DECIMAL_REGEX,
  getActionValue,
} from '../action-info.helpers'
import { type FormScenario, getScenarioTimeout, type SubmitScenario } from '../scenario/types'
import { submitLoanForm } from './loan-form.helpers'

const getResetPositionConvertedInput = () =>
  cy.get('[data-testid="reset-position-input-converted-borrowed"] input[type="text"]', TIMEOUTS['ui.render'])

const getResetPositionWalletInput = () =>
  cy.get('[data-testid="reset-position-input-user-borrowed"] input[type="text"]', TIMEOUTS['ui.render'])

export function checkClosePositionDetailsLoaded(scenario: FormScenario, { debt }: { debt: Decimal }) {
  const category = getScenarioTimeout(scenario, 'simulation')
  cy.get('[data-testid="loan-action-settings"] [data-testid="borrow-slippage"]').should('be.visible')
  cy.get('[data-testid="outstanding-debt"]', TIMEOUTS[getScenarioTimeout(scenario, 'contractRead')])
    .invoke('text')
    .should('match', DECIMAL_REGEX) // first check the number is displayed before converting to number
  cy.get('[data-testid="outstanding-debt"]')
    .invoke('text')
    .should(val => {
      const actualDebt = Number(/[\d.]+/.exec(val)?.[0]) // parse the first number
      expect(actualDebt).to.be.closeTo(Number(debt), Number(debt) * 0.01)
    })
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
  cy.get('[data-testid="you-recover"]', TIMEOUTS[category]).invoke('text').should('match', DECIMAL_REGEX)
  checkEstimatedTxCost({ category })
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
}

export const checkPositionClosed = (scenario: FormScenario) => {
  cy.get('[data-testid="outstanding-debt"]', TIMEOUTS[getScenarioTimeout(scenario, 'contractRead')]).should('not.exist')
  cy.contains('Outstanding debt').should('be.visible') // the table is still loaded
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
}

export const submitClosePositionForm = (scenario: SubmitScenario) =>
  submitLoanForm(scenario, {
    form: 'close-position',
    message: 'Position closed successfully!',
    approvalMessage: 'Approved closing position',
  })

export function checkResetPositionInputsLoaded({ convertedBorrowed }: { convertedBorrowed: Decimal }) {
  getResetPositionConvertedInput().should('have.value', convertedBorrowed)
  getResetPositionConvertedInput().should('be.disabled')
  getResetPositionWalletInput().should('have.value', '')
}

export const checkResetPositionMinimumWalletMessage = () => {
  cy.get('[data-testid="reset-position-input-user-borrowed"]')
    .should('contain.text', 'Increase amount to push future liquidation threshold lower')
    .and('contain.text', 'Minimum from wallet:')
}

export function checkResetPositionDetailsLoaded(scenario: FormScenario, { debt }: { debt: DebtCheck }) {
  const category = getScenarioTimeout(scenario, 'simulation')
  getActionValue('borrow-price-range', category).should('match', DECIMAL_RANGE_REGEX)
  getActionValue('borrow-apr', category).should('include', '%')
  checkEstimatedTxCost({ category })
  checkDebt(scenario, debt)
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
}

export function writeResetPositionWalletAmount({ amount }: { amount: Decimal }) {
  getResetPositionWalletInput().clear()
  getResetPositionWalletInput().type(amount)
  getResetPositionWalletInput().blur()
  getResetPositionWalletInput().should('have.value', amount)
}

export const clickResetPositionMinimumWalletAmount = (scenario: FormScenario) => {
  cy.get(
    '[data-testid="reset-position-input-user-borrowed"] [data-testid="helper-message-number-0"]',
    TIMEOUTS[getScenarioTimeout(scenario, 'simulation')],
  ).click()
}

export const checkResetPositionWalletAmount = ({ amount }: { amount: Decimal }) =>
  getResetPositionWalletInput().should('have.value', amount)

export const submitResetPositionForm = (scenario: SubmitScenario, { message }: { message: string }) =>
  submitLoanForm(scenario, { form: 'reset-position', message, approvalMessage: 'Approved reset' })
