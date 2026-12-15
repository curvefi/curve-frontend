import type { Decimal } from '@primitives/decimal.utils'
import { checkCurrentCollateral, touchCollateralForm } from '../../../forms/collateral.helpers'
import type { RpcScenario } from '../../types'

/** The form shows the new collateral read from the fork */
export const assertCollateralChanged = (
  scenario: RpcScenario,
  { input, collateral }: { input: 'add-collateral-input' | 'remove-collateral-input'; collateral: Decimal },
) => {
  touchCollateralForm(input)
  checkCurrentCollateral(scenario, collateral)
}
