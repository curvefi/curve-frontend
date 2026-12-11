import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { checkEstimatedTxCost, getActionValue, touchInput } from '../action-info.helpers'
import { type FormScenario, getScenarioTimeout, type SubmitScenario } from '../scenario/types'
import { submitLoanForm } from './loan-form.helpers'

type CollateralInput = 'add-collateral-input' | 'remove-collateral-input'

export const getCollateralInput = (testId: CollateralInput) =>
  cy.get(`[data-testid="${testId}"] input[type="text"]`, TIMEOUTS['ui.render']).first()

export const submitCollateralAddForm = (scenario: SubmitScenario) =>
  submitLoanForm(scenario, {
    form: 'add-collateral',
    message: 'Collateral added',
    approvalMessage: 'Approved collateral addition',
  })

export const submitCollateralRemoveForm = (scenario: SubmitScenario) =>
  submitLoanForm(scenario, { form: 'remove-collateral', message: 'Collateral removed' })

export const touchCollateralForm = (testId: CollateralInput) => touchInput(() => getCollateralInput(testId))

export const checkCollateralDetailsLoaded = (
  scenario: FormScenario,
  { current, future }: { current: Decimal; future: Decimal },
) => {
  const category = getScenarioTimeout(scenario, 'simulation')
  getActionValue('borrow-collateral', category, 'previous').should('equal', formatNumber(current, 'token.amount'))
  getActionValue('borrow-collateral', category).should('equal', formatNumber(future, 'token.amount'))
  checkEstimatedTxCost({ hasValue: scenario.hasApi, category })
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
}

export const checkCurrentCollateral = (scenario: FormScenario, expected: Decimal) => {
  const category = getScenarioTimeout(scenario, 'simulation')
  const formatted = formatNumber(expected, 'token.amount')
  getActionValue('borrow-collateral', category).should('equal', formatted)
  getActionValue('borrow-collateral', category, 'previous').should('equal', formatted)
}
