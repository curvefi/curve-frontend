import type { Decimal } from '@primitives/decimal.utils'
import { checkCurrentDebt } from '../../../action-info.helpers'
import { touchBorrowMoreForm } from '../../../forms/borrow-more.helpers'
import { checkLeverageCheckbox, type LeverageToggle } from '../../../forms/create-loan.helpers'
import type { RpcScenario } from '../../types'

/** The form shows the new debt read from the fork */
export const assertBorrowedMore = (
  scenario: RpcScenario,
  { debt, leverage }: { debt: Decimal; leverage: LeverageToggle },
) => {
  cy.get('@onPricesUpdated').should('have.been.called')
  touchBorrowMoreForm() // make sure the new debt is shown
  checkCurrentDebt(scenario, debt)
  checkLeverageCheckbox(leverage)
}
