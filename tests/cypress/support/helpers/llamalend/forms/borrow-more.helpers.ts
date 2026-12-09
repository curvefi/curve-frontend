import {
  checkLeverageCheckbox,
  toggleLeverage,
  waitForRoutesLoaded,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import { checkDebt, checkEstimatedTxCost, DECIMAL_REGEX, getActionValue, touchInput } from '../action-info.helpers'
import { type FormScenario, getScenarioTimeout, type SubmitScenario } from '../scenario/types'
import { submitLoanForm } from './loan-form.helpers'

type BorrowMoreField = 'collateral' | 'user-borrowed' | 'debt'

const getBorrowMoreInput = (field: BorrowMoreField) =>
  cy.get(`[data-testid="borrow-more-input-${field}"] input[type="text"]`, TIMEOUTS['ui.render']).first()

const getDebtInput = () => getBorrowMoreInput('debt')
const getCollateralInput = () => getBorrowMoreInput('collateral')

export function writeBorrowMoreForm(
  scenario: FormScenario,
  {
    debt,
    userCollateral,
    leverageEnabled,
    hasBorrowMoreLeverage,
    waitForRoutes,
  }: {
    debt: Decimal
    userCollateral?: Decimal
    leverageEnabled: boolean
    hasBorrowMoreLeverage: boolean
    waitForRoutes?: boolean
  },
) {
  if (userCollateral) {
    getCollateralInput().clear()
    getCollateralInput().type(userCollateral)
  }
  getDebtInput().clear()
  getDebtInput().type(debt)
  getDebtInput().blur() // make sure field is touched to open the action info list
  if (leverageEnabled) toggleLeverage()
  checkLeverageCheckbox({ leverageEnabled, hasLeverage: hasBorrowMoreLeverage })
  if (waitForRoutes) waitForRoutesLoaded(scenario, 'borrow-more-submit-button')
}

export const touchBorrowMoreForm = () => touchInput(getDebtInput)

export function checkBorrowMoreDetailsLoaded(
  scenario: FormScenario,
  {
    leverageEnabled,
    expectedFutureDebt,
    expectedCurrentDebt,
    borrowedSymbol,
    controllerApproved = true,
  }: {
    expectedFutureDebt: Decimal
    expectedCurrentDebt: Decimal
    leverageEnabled: boolean
    borrowedSymbol: string
    controllerApproved?: boolean
  },
) {
  const category = getScenarioTimeout(scenario, 'simulation')
  getActionValue('borrow-apr', category).should('include', '%')
  getActionValue('borrow-health', category).should('match', DECIMAL_REGEX)
  getActionValue('borrow-health', category, 'previous').should('match', DECIMAL_REGEX)
  getActionValue('borrow-liquidation-buffer', category).should('include', '%')
  checkEstimatedTxCost({ hasValue: scenario.hasApi && controllerApproved, category })
  checkDebt(scenario, { current: expectedCurrentDebt, future: expectedFutureDebt, symbol: borrowedSymbol })
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
  if (leverageEnabled) {
    cy.get('[data-testid="loan-action-settings"]').within(() => {
      getActionValue('borrow-price-impact', category).should('include', '%')
      cy.get('[data-testid="borrow-slippage"]').should('be.visible')
      getActionValue('borrow-slippage', 'ui.render').should('include', '%')
    })
  }
}

export const submitBorrowMoreForm = (
  scenario: SubmitScenario,
  { controllerApproved = true }: { controllerApproved?: boolean } = {},
) =>
  submitLoanForm(scenario, {
    form: 'borrow-more',
    message: 'Borrowed more!',
    approvalMessage: 'Approved borrow more',
    approveDelegation: !controllerApproved,
  })
