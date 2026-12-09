import type { Decimal } from '@primitives/decimal.utils'
import type { SubmitScenario } from '../../scenario/types'
import {
  checkSupplyActionInfoValues,
  checkSupplySubmitButtonText,
  submitSupplyForm,
  writeSupplyInput,
  checkSupplyAlert,
  type SupplySubmitOptions,
} from './supply.helpers'

export const submitStakeForm = (scenario: SubmitScenario, options: SupplySubmitOptions = {}) =>
  submitSupplyForm(scenario, {
    form: 'stake',
    message: 'Stake successful!',
    approvalMessage: 'Approved stake',
    ...options,
  })

/**
 * Fill in the stake form with the specified underlying asset value.
 */
export const writeStakeForm = ({ assets }: { assets: Decimal }) => writeSupplyInput({ type: 'stake', amount: assets })

/**
 * Check the stake submit state for enabled and disabled markets.
 */
export function checkStakeSubmit(
  scenario: SubmitScenario,
  {
    buttonText,
    hasGauge = true,
    gaugeKilled = false,
  }: { buttonText: string; hasGauge?: boolean; gaugeKilled?: boolean },
) {
  cy.get('[data-testid="alert-gauge-killed"]').should(gaugeKilled ? 'be.visible' : 'not.exist')

  if (!hasGauge) {
    cy.get('[data-testid="supply-stake-submit-button"]').should('not.exist')

    checkSupplyAlert('alert-no-gauge')

    return
  }

  checkSupplySubmitButtonText(scenario, { type: 'stake', buttonText })
}

/**
 * Check all stake detail values are loaded and valid.
 * The action info list is expected to be opened before calling this function.
 */
export function checkStakeDetailsLoaded(
  scenario: SubmitScenario,
  {
    vaultShares,
    prevVaultShares,
    suppliedAssets,
    prevSuppliedAssets,
    expectedButtonText = 'Stake',
    symbol = 'crvUSD',
  }: {
    vaultShares?: Decimal
    prevVaultShares?: Decimal
    suppliedAssets?: Decimal
    prevSuppliedAssets?: Decimal
    expectedButtonText?: string
    symbol?: string
  },
) {
  checkSupplyActionInfoValues(scenario, { vaultShares, prevVaultShares, suppliedAssets, prevSuppliedAssets, symbol })
  checkSupplySubmitButtonText(scenario, { type: 'stake', buttonText: expectedButtonText })
}
