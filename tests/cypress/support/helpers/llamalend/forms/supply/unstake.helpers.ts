import type { Decimal } from '@primitives/decimal.utils'
import type { SubmitScenario } from '../../scenario/types'
import {
  checkSupplyActionInfoValues,
  checkSupplySubmitButtonText,
  submitSupplyForm,
  writeSupplyInput,
} from './supply.helpers'

export const submitUnstakeForm = (scenario: SubmitScenario) =>
  submitSupplyForm(scenario, { form: 'unstake', message: 'Unstake successful!' })

/**
 * Fill in the unstake form with the specified underlying asset value.
 */
export const writeUnstakeForm = ({ assets }: { assets: Decimal }) =>
  writeSupplyInput({ type: 'unstake', amount: assets })

/**
 * Check all unstake detail values are loaded and valid.
 * The action info list is expected to be opened before calling this function.
 */
export function checkUnstakeDetailsLoaded(
  scenario: SubmitScenario,
  {
    vaultShares,
    prevVaultShares,
    suppliedAssets,
    prevSuppliedAssets,
    supplyApr,
    expectedButtonText = 'Unstake',
    symbol = 'crvUSD',
  }: {
    vaultShares?: Decimal
    prevVaultShares?: Decimal
    suppliedAssets?: Decimal
    prevSuppliedAssets?: Decimal
    supplyApr?: number
    expectedButtonText?: string
    symbol?: string
  },
) {
  checkSupplyActionInfoValues(scenario, {
    vaultShares,
    prevVaultShares,
    suppliedAssets,
    prevSuppliedAssets,
    supplyApr,
    symbol,
  })
  checkSupplySubmitButtonText(scenario, { type: 'unstake', buttonText: expectedButtonText })
}
