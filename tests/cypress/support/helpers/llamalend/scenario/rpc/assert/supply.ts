import type { Decimal } from '@primitives/decimal.utils'
import {
  checkCurrentStakedAmount,
  checkCurrentSuppliedAmount,
  touchSupplyInput,
} from '../../../forms/supply/supply.helpers'
import type { RpcScenario } from '../../types'

/** The form shows the new supplied amount read from the fork */
export const assertSupplied = (
  scenario: RpcScenario,
  { form, supplied }: { form: 'deposit' | 'withdraw'; supplied: Decimal },
) => {
  touchSupplyInput(form)
  checkCurrentSuppliedAmount(scenario, supplied)
}

/** The form shows the new staked shares and supplied amount read from the fork */
export const assertStaked = (
  scenario: RpcScenario,
  { form, supplied }: { form: 'stake' | 'unstake'; supplied: Decimal },
) => {
  touchSupplyInput(form)
  checkCurrentStakedAmount(scenario, { expectedAmountSupplied: supplied })
}
