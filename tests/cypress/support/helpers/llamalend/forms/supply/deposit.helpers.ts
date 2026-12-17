import { SOLVENCY_THRESHOLDS } from '@/llamalend/markets.constants'
import type { Decimal } from '@primitives/decimal.utils'
import type { SubmitScenario } from '../../scenario/types'
import {
  checkSupplyActionInfoValues,
  checkSupplySubmitButtonText,
  submitSupplyForm,
  writeSupplyInput,
  type SupplySubmitOptions,
} from './supply.helpers'

export const submitDepositForm = (scenario: SubmitScenario, options: SupplySubmitOptions = {}) =>
  submitSupplyForm(scenario, {
    form: 'deposit',
    message: 'Deposit successful!',
    approvalMessage: 'Approved deposit',
    ...options,
  })

/**
 * Fill in the deposit form with the specified amount.
 */
export const writeDepositForm = ({ amount }: { amount: Decimal }) => writeSupplyInput({ type: 'deposit', amount })

/**
 * Check the deposit submit state for enabled and disabled markets.
 */
export function checkDepositSubmit(
  scenario: SubmitScenario,
  {
    buttonText,
    withDisabledAlert,
    solvencyPercent,
  }: { buttonText: string; withDisabledAlert?: boolean; solvencyPercent: number },
) {
  if (withDisabledAlert || solvencyPercent < SOLVENCY_THRESHOLDS.low) {
    cy.get('[data-testid="supply-deposit-submit-button"]').should('not.exist')
    cy.get('[data-testid="alert-disable-form"]').should('exist')
    return
  }

  checkSupplySubmitButtonText(scenario, { type: 'deposit', buttonText })
}

/**
 * Check all deposit detail values are loaded and valid.
 * The action info list is expected to be opened before calling this function.
 */
export const checkDepositDetailsLoaded = (
  scenario: SubmitScenario,
  {
    suppliedAssets,
    prevSuppliedAssets,
    symbol = 'crvUSD',
  }: { suppliedAssets: Decimal; prevSuppliedAssets: Decimal; symbol?: string },
) => {
  checkSupplyActionInfoValues(scenario, { suppliedAssets, prevSuppliedAssets, symbol })
}
