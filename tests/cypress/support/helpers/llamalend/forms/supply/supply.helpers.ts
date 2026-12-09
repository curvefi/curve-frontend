import { submitAndExpectToast, type ToastOptions } from '@cy/support/helpers/toast.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { closeTo } from '@cy/support/ui'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { decimalSum } from '@ui/lib/decimal'
import { REFRESH_INTERVAL, TIME_FRAMES } from '@ui/lib/time'
import {
  checkEstimatedTxCost as checkEstimatedTxCostValue,
  DECIMAL_REGEX,
  getActionValue,
} from '../../action-info.helpers'
import { type FormScenario, getScenarioTimeout, getWalletTimeout, type SubmitScenario } from '../../scenario/types'

type SupplyFormType = 'deposit' | 'withdraw' | 'stake' | 'unstake'
export type SupplySubmitOptions = { confirmLowSolvency?: boolean; assertBlocked?: () => void }
export type SupplyActionType = SupplyFormType | 'claim-crv-rewards' | 'claim-other-rewards'
export const REWARD_ACCRUAL_SECONDS = TIME_FRAMES.WEEK

const getSupplyInput = (type: SupplyFormType) =>
  cy.get(`[data-testid="supply-${type}-input"] input[type="text"]`, TIMEOUTS['ui.render'])

export const checkSupplyInputValidation = ({ type, max }: { type: SupplyFormType; max: Decimal }) => {
  getSupplyInput(type).should('have.value', '')
  cy.get(`[data-testid="supply-${type}-submit-button"]`).should('be.disabled')
  writeSupplyInput({ type, amount: '0' })
  cy.get(`[data-testid="supply-${type}-input"] [data-testid="helper-message-error"]`).should(
    'contain.text',
    'amount must be a positive number',
  )
  cy.get(`[data-testid="supply-${type}-submit-button"]`).should('be.disabled')
  writeSupplyInput({ type, amount: decimalSum(max, '1') })
  cy.get(`[data-testid="supply-${type}-input"] [data-testid="helper-message-error"]`)
    .should('contain.text', 'Amount exceeds maximum of')
    .find('[data-testid="helper-message-number-0"]')
    .should('have.attr', 'data-value', max)
  cy.get(`[data-testid="supply-${type}-submit-button"]`).should('be.disabled')
}

export const checkSupplyFormReset = ({ type }: { type: SupplyFormType }) =>
  getSupplyInput(type).should('have.value', '')

const getSupplyInputBalanceValue = (scenario: FormScenario, type: SupplyFormType) =>
  cy.get(
    `[data-testid="supply-${type}-input"] [data-testid="balance-value"]`,
    TIMEOUTS[getScenarioTimeout(scenario, 'balances')],
  )

export const getSupplyInputBalanceValueAttr = (scenario: FormScenario, { type }: { type: SupplyFormType }) =>
  getSupplyInputBalanceValue(scenario, type).invoke(
    TIMEOUTS[getScenarioTimeout(scenario, 'balances')],
    'attr',
    'data-value',
  )

export const selectMaxSupplyInput = (scenario: FormScenario, { type }: { type: SupplyFormType }) => {
  getSupplyInputBalanceValue(scenario, type)
    .should(value => expect(Number(value.attr('data-value'))).gt(0))
    .click()
  cy.get(`[data-testid="supply-${type}-input"] input[type="text"]`, TIMEOUTS['ui.render'])
    .invoke(TIMEOUTS['ui.render'], 'attr', 'data-value')
    .should(value => expect(Number(value)).gt(0))
  cy.get('[data-testid="supply-action-info-list"]', TIMEOUTS['ui.render']).should('be.visible')
}

// eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- Existing violation before enabling this rule.
export const writeSupplyInput = ({ type, amount }: { type: SupplyFormType; amount: Decimal | string }) => {
  getSupplyInput(type).clear()
  getSupplyInput(type).type(amount)
  blurSupplyInput(type)
}

const blurSupplyInput = (type: SupplyFormType) => {
  getSupplyInput(type).blur()
  cy.get('[data-testid="supply-action-info-list"]', TIMEOUTS['ui.render']).should('be.visible')
}

export const touchSupplyInput = (type: SupplyFormType) => {
  getSupplyInput(type).should('have.value', '')
  getSupplyInput(type).type('0')
  blurSupplyInput(type)
}

export const submitSupplyForm = (
  scenario: SubmitScenario,
  {
    form,
    confirmLowSolvency = false,
    assertBlocked,
    ...toastOptions
  }: SupplySubmitOptions & ToastOptions & { form: SupplyActionType },
) =>
  submitAndExpectToast(
    () => {
      cy.get(`[data-testid="supply-${form}-submit-button"]`).click(TIMEOUTS['ui.interaction'])
      if (confirmLowSolvency) {
        cy.get('[data-testid="low-solvency-action-submit-button"]').should('be.disabled')
        if (assertBlocked) cy.then(assertBlocked)
        cy.get('[data-testid="low-solvency-action-checkbox"]').click()
        cy.get('[data-testid="low-solvency-action-submit-button"]').click()
      }
    },
    toastOptions,
    getWalletTimeout(scenario, 'submit'),
  )

export const checkSupplySubmitButtonText = (
  scenario: SubmitScenario,
  { type, buttonText }: { type: SupplyFormType; buttonText: string },
) =>
  cy
    .get(`[data-testid="supply-${type}-submit-button"]`, TIMEOUTS[getWalletTimeout(scenario, 'allowance')])
    .should('have.text', buttonText)

export const checkSupplyActionInfoValues = (
  scenario: FormScenario,
  {
    supplyApy,
    prevSupplyApy,
    vaultShares,
    prevVaultShares,
    suppliedAssets,
    prevSuppliedAssets,
    supplyApr = 0,
    symbol,
  }: {
    supplyApy?: string
    prevSupplyApy?: string
    vaultShares?: string
    prevVaultShares?: string
    suppliedAssets?: string
    prevSuppliedAssets?: string
    supplyApr?: number
    symbol?: string
  },
) => {
  const category = getScenarioTimeout(scenario, 'simulation')
  cy.get('[data-testid="supply-action-info-list"]').should('be.visible')

  if (supplyApy != null) {
    getActionValue('supply-apy', category).should('equal', formatNumber(supplyApy as Decimal, 'percent.rate'))
  }
  if (prevSupplyApy != null) {
    getActionValue('supply-apy', category, 'previous').should(
      'equal',
      formatNumber(prevSupplyApy as Decimal, 'percent.rate'),
    )
  }
  if (vaultShares != null) {
    getActionValue('supply-vault-shares', category).should(
      'equal',
      formatNumber(vaultShares as Decimal, { abbreviate: true }),
    )
  }
  if (prevVaultShares != null) {
    getActionValue('supply-vault-shares', category, 'previous').should(
      'equal',
      formatNumber(prevVaultShares as Decimal, { abbreviate: true }),
    )
  }
  if (suppliedAssets != null) {
    getActionValue('supply-amount', category).should(
      'equal',
      formatNumber(suppliedAssets as Decimal, { abbreviate: false }),
    )
  }
  if (prevSuppliedAssets != null) {
    if (supplyApr) {
      const expectedAssets =
        +prevSuppliedAssets * (1 + (supplyApr * REWARD_ACCRUAL_SECONDS * REFRESH_INTERVAL['1s']) / TIME_FRAMES.YEAR_MS)
      // Allow one cent for display rounding and the APR estimate's compounding difference.
      getActionValue('supply-amount', category, 'previous').should(closeTo(expectedAssets, 0.01))
    } else {
      getActionValue('supply-amount', category, 'previous').should(
        'equal',
        formatNumber(prevSuppliedAssets as Decimal, { abbreviate: false }),
      )
    }
  }
  if (symbol) {
    getActionValue('supply-amount', category, 'right').should('contain', symbol)
  }

  checkEstimatedTxCostValue({ hasValue: scenario.hasApi, category })
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
}

export const checkSupplyAlert = (testId: string) => {
  cy.get(`[data-testid="${testId}"]`).should('be.visible')
}

/**
 * Check the current supplied amount after a supply action.
 */
export function checkCurrentSuppliedAmount(scenario: FormScenario, expectedAmount: Decimal) {
  const category = getScenarioTimeout(scenario, 'simulation')
  const expected = formatNumber(expectedAmount, 'token.amount')
  getActionValue('supply-amount', category).should('equal', expected)
  getActionValue('supply-amount', category, 'previous').should('equal', expected)
}

/**
 * Check the current staked vault shares and supplied amount after a stake/unstake action.
 */
export function checkCurrentStakedAmount(
  scenario: FormScenario,
  { expectedAmountSupplied }: { expectedAmountSupplied: Decimal },
) {
  const category = getScenarioTimeout(scenario, 'simulation')
  if (+expectedAmountSupplied) {
    getActionValue('supply-vault-shares', category).should('match', DECIMAL_REGEX)
    getActionValue('supply-vault-shares', category, 'previous').should('match', DECIMAL_REGEX)
  } else {
    getActionValue('supply-vault-shares', category).should('equal', '0')
    getActionValue('supply-vault-shares', category, 'previous').should('equal', '0')
  }

  const expectedAmount = formatNumber(expectedAmountSupplied, 'token.amount')
  getActionValue('supply-amount', category).should('equal', expectedAmount)
  getActionValue('supply-amount', category, 'previous').should('equal', expectedAmount)
}
