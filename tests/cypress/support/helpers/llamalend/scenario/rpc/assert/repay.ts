import type { Decimal } from '@primitives/decimal.utils'
import { checkDebt } from '../../../action-info.helpers'
import { touchRepayLoanForm } from '../../../forms/repay.helpers'
import type { RpcScenario } from '../../types'

/** The form shows the remaining debt read from the fork */
export const assertRepaid = (scenario: RpcScenario, { debt }: { debt: Decimal }) => {
  cy.get('@onPricesUpdated').should('have.been.called')
  touchRepayLoanForm() // make sure the new debt is shown
  checkDebt(scenario, { current: debt, future: debt, symbol: scenario.market.borrowed.symbol })
}
