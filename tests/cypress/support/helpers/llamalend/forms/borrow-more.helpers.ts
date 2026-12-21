import {
  checkLeverageCheckbox,
  checkSwapDetails,
  type LeverageMode,
  toggleLeverage,
  waitForRoutesLoaded,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import {
  checkDebt,
  checkEstimatedTxCost,
  DECIMAL_RANGE_REGEX,
  DECIMAL_REGEX,
  getActionValue,
  touchInput,
} from '../action-info.helpers'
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
    leverageMode,
    waitForRoutes,
  }: { debt: Decimal; userCollateral?: Decimal; leverageMode: LeverageMode; waitForRoutes?: boolean },
) {
  if (userCollateral) {
    getCollateralInput().clear()
    getCollateralInput().type(userCollateral)
  }
  getDebtInput().clear()
  getDebtInput().type(debt)
  if (leverageMode === 'on') toggleLeverage()
  checkLeverageCheckbox(leverageMode)
  if (waitForRoutes) waitForRoutesLoaded(scenario, 'borrow-more-submit-button')
}

export const touchBorrowMoreForm = () => touchInput(getDebtInput)

export function checkBorrowMoreDetailsLoaded(
  scenario: FormScenario,
  {
    leverageMode,
    expectedFutureDebt,
    expectedCurrentDebt,
    borrowedSymbol,
    hasPriceImpact = true,
  }: {
    expectedFutureDebt: Decimal
    expectedCurrentDebt: Decimal
    leverageMode: LeverageMode
    borrowedSymbol: string
    hasPriceImpact?: boolean
  },
) {
  const category = getScenarioTimeout(scenario, 'simulation')
  getActionValue('borrow-apr', category).should('include', '%')
  getActionValue('borrow-price-range', category).should('match', DECIMAL_RANGE_REGEX)
  getActionValue('borrow-health', category).should('match', DECIMAL_REGEX)
  getActionValue('borrow-health', category, 'previous').should('match', DECIMAL_REGEX)
  getActionValue('borrow-liquidation-buffer', category).should('include', '%')
  checkEstimatedTxCost({ hasValue: scenario.hasApi && scenario.controllerApproved !== false, category })
  checkDebt(scenario, { current: expectedCurrentDebt, future: expectedFutureDebt, symbol: borrowedSymbol })
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
  if (leverageMode === 'on') checkSwapDetails(scenario, { hasPriceImpact })
}

export const submitBorrowMoreForm = (scenario: SubmitScenario) =>
  submitLoanForm(scenario, {
    form: 'borrow-more',
    message: 'Borrowed more!',
    approvalMessage: 'Approved borrow more',
    approveController: scenario.controllerApproved === false,
  })
