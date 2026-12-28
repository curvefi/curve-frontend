import type { Decimal } from '@primitives/decimal.utils'
import { checkCurrentDebt } from '../../../action-info.helpers'
import { touchBorrowMoreForm } from '../../../forms/borrow-more.helpers'
import { checkLeverageCheckbox, type LeverageMode } from '../../../forms/create-loan.helpers'
import type { RpcScenario } from '../../types'

/** The form shows the new debt read from the fork */
export const assertBorrowedMore = (
  scenario: RpcScenario,
  { debt, leverageMode }: { debt: Decimal; leverageMode: LeverageMode },
) => {
  touchBorrowMoreForm() // make sure the new debt is shown
  checkCurrentDebt(scenario, debt)
  checkLeverageCheckbox(leverageMode)
}
