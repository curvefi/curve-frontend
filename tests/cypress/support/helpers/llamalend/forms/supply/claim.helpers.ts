import type { Address } from 'viem'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { checkEstimatedTxCost as checkEstimatedTxCostValue } from '../../action-info.helpers'
import { hasClaimableOtherRewards } from '../../fork/supply-claim-setup.helpers'
import { type FormScenario, getScenarioTimeout, type RpcScenario, type SubmitScenario } from '../../scenario/types'
import { submitSupplyForm, SupplyActionType } from './supply.helpers'

const CLAIMABLE_AMOUNT_REGEX = /(\d[\d,]*(?:\.\d+)?)/
type ClaimRewardType = 'crv' | 'other'
const submitClaimForm = (scenario: SubmitScenario, type: SupplyActionType) =>
  submitSupplyForm(scenario, { form: type, message: 'Claimed rewards!' })

const getClaimSubmitButton = (scenario: FormScenario, type: ClaimRewardType) =>
  cy.get(
    `[data-testid="supply-claim-${type}-rewards-submit-button"]`,
    TIMEOUTS[getScenarioTimeout(scenario, 'contractRead')],
  )

export const submitClaimAndSettle = (
  scenario: SubmitScenario,
  type: ClaimRewardType,
  { waitForEmptyState = false }: { waitForEmptyState?: boolean } = {},
) => {
  const rewardTypeId: SupplyActionType = `claim-${type}-rewards`
  return submitClaimForm(scenario, rewardTypeId).then(() => {
    if (waitForEmptyState) {
      getClaimSubmitButton(scenario, type).should('be.disabled')
      touchClaimForm(scenario, rewardTypeId)
    }
  })
}

/**
 * The claim tab has no editable inputs, so "touching" it means waiting for the
 * post-claim refetch to settle into the empty state.
 */
const touchClaimForm = (scenario: FormScenario, type: string) => {
  cy.get(`[data-testid="supply-${type}-submit-button"]`, TIMEOUTS[getScenarioTimeout(scenario, 'contractRead')]).should(
    'be.disabled',
  )
}

/** Validates the structural state of the claim tab - button state, error presence, and empty state visibility. */
export function validateClaimTabState(
  scenario: FormScenario,
  {
    crvButtonDisabled = true,
    otherRewardsButtonDisabled = true,
    noRewards = crvButtonDisabled && otherRewardsButtonDisabled,
  }: { crvButtonDisabled?: boolean; otherRewardsButtonDisabled?: boolean; noRewards?: boolean } = {},
) {
  getClaimSubmitButton(scenario, 'crv').should(crvButtonDisabled ? 'be.disabled' : 'not.be.disabled')
  getClaimSubmitButton(scenario, 'other').should(otherRewardsButtonDisabled ? 'be.disabled' : 'not.be.disabled')
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
  cy.get('[data-testid="supply-claim-empty-state"]', TIMEOUTS[getScenarioTimeout(scenario, 'contractRead')]).should(
    noRewards ? 'be.visible' : 'not.exist',
  )
}

/**
 * Validates that claim details are structurally loaded and valid.
 * Focuses on structural completeness: data exists, amounts are valid numbers, notional values are present, and action info
 * is loaded.
 */
export function checkClaimDetailsLoaded(
  scenario: FormScenario,
  {
    hasCrvRewards = true,
    hasOtherRewards = true,
    expectedSymbols,
    checkEstimatedTxCost = hasCrvRewards || hasOtherRewards,
  }: {
    hasCrvRewards?: boolean
    hasOtherRewards?: boolean
    expectedSymbols?: string[]
    checkEstimatedTxCost?: boolean
  } = {},
) {
  const category = getScenarioTimeout(scenario, 'simulation')
  if (!hasCrvRewards && !hasOtherRewards) {
    return cy.get('[data-testid="claim-action-info-list"]').should('not.be.visible')
  }

  // The table's test ID is absent while either reward query is loading.
  cy.get(
    '[data-testid="data-table"] [data-testid="data-table-cell-token"]',
    TIMEOUTS[getScenarioTimeout(scenario, 'contractRead')],
  ).should('have.length.at.least', 1)
  cy.get('[data-testid="claim-action-info-list"]').should('be.visible')

  if (checkEstimatedTxCost) {
    checkEstimatedTxCostValue({
      hasValue: hasCrvRewards && scenario.hasApi,
      name: 'claim-crv-rewards-estimated-tx-cost',
      category,
    })

    checkEstimatedTxCostValue({
      hasValue: hasOtherRewards && scenario.hasApi,
      name: 'claim-other-rewards-estimated-tx-cost',
      category,
    })
  }

  cy.get('[data-testid="data-table-cell-token"]').each($row => {
    const [, match] = CLAIMABLE_AMOUNT_REGEX.exec($row.text().replaceAll(',', '')) ?? []
    expect(match).to.not.equal(undefined)
    expect(Number(match)).to.be.greaterThan(0)
  })
  cy.get('[data-testid="data-table-cell-notional"]').should('have.length.at.least', 1)

  if (expectedSymbols && expectedSymbols.length > 1) {
    cy.get('[data-testid="rewards-value"]').should('be.visible')
  }

  expectedSymbols?.forEach(symbol => {
    cy.get('[data-testid="data-table-cell-token"]').contains(symbol)
  })
}

/**
 * Validates exact data values in the claim rewards table.
 * Performs precise matching of amounts, symbols, and notional values.
 */
export function checkClaimTableState({
  rows,
  totalNotional,
}: {
  rows: { amount: string; symbol: string; notional?: number }[]
  totalNotional?: number
}) {
  if (!rows.length) return

  cy.get('[data-testid="data-table-cell-token"]').should('have.length', rows.length)
  cy.get('[data-testid="data-table-cell-notional"]').should('have.length', rows.length)

  rows.forEach(({ amount, symbol, notional }, index) => {
    cy.get('[data-testid="data-table-cell-token"]')
      .eq(index)
      .within(() => {
        cy.contains(formatNumber(amount as Decimal, { abbreviate: false })).should('be.visible')
        cy.contains(symbol).should('be.visible')
      })

    cy.get('[data-testid="data-table-cell-notional"]')
      .eq(index)
      .contains(notional == null ? '-' : formatNumber(notional, 'usd.notional'))
  })

  if (rows.length > 1 && totalNotional != null) {
    cy.get('[data-testid="rewards-value"]').should('be.visible')
    cy.contains(formatNumber(totalNotional, 'usd.notional')).should('be.visible')
  }
}

/** Claims the CRV rewards, and the external rewards if any */
export const claimSupplyRewards = (scenario: RpcScenario, { gaugeAddress }: { gaugeAddress: Address }) =>
  hasClaimableOtherRewards({ vnet: scenario.vnet, userAddress: scenario.userAddress, gaugeAddress }).then(
    hasOtherRewards => {
      checkClaimDetailsLoaded(scenario, { hasOtherRewards })
      submitClaimAndSettle(scenario, 'crv', { waitForEmptyState: true })
      if (hasOtherRewards) {
        // each claim mines a block, so a few seconds of CRV may be claimable again and the tab can't settle empty
        submitClaimAndSettle(scenario, 'other', { waitForEmptyState: true })
      } else {
        validateClaimTabState(scenario)
      }
    },
  )
