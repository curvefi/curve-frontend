import type { Decimal } from '@primitives/decimal.utils'
import type { SubmitScenario } from '../../scenario/types'
import {
  checkSupplyActionInfoValues,
  checkSupplySubmitButtonText,
  submitSupplyForm,
  writeSupplyInput,
} from './supply.helpers'

export const submitWithdrawForm = (scenario: SubmitScenario) =>
  submitSupplyForm(scenario, { form: 'withdraw', message: 'Withdraw successful!' })

/**
 * Fill in the withdraw form with the specified amount.
 */
export const writeWithdrawForm = ({ amount }: { amount: Decimal }) => writeSupplyInput({ type: 'withdraw', amount })

/**
 * Check all withdraw detail values are loaded and valid.
 * The action info list is expected to be opened before calling this function.
 */
export function checkWithdrawDetailsLoaded(
  scenario: SubmitScenario,
  {
    suppliedAssets,
    prevSuppliedAssets,
    expectedButtonText = 'Withdraw',
    symbol = 'crvUSD',
  }: { suppliedAssets: Decimal; prevSuppliedAssets: Decimal; expectedButtonText?: string; symbol?: string },
) {
  checkSupplyActionInfoValues(scenario, { suppliedAssets, prevSuppliedAssets, symbol })
  checkSupplySubmitButtonText(scenario, { type: 'withdraw', buttonText: expectedButtonText })
}
