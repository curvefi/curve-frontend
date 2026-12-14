import { submitAndExpectToast, type ToastOptions } from '@cy/support/helpers/toast.helpers'
import { TIMEOUTS, getTimeoutCategory } from '@cy/support/timeout-categories'
import { closeTo } from '@cy/support/ui'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import { decimalSum } from '@ui/lib/decimal'
import { REFRESH_INTERVAL, TIME_FRAMES } from '@ui/lib/time'
import {
  checkEstimatedTxCost as checkEstimatedTxCostValue,
  DECIMAL_REGEX,
  getActionInfo,
  getActionValue,
} from '../action-info.helpers'

type SupplyFormType = 'deposit' | 'withdraw' | 'stake' | 'unstake'
type SupplyInputOptions = { type: SupplyFormType; isMocked?: boolean }
export type SupplySubmitOptions = { isMocked?: boolean; confirmLowSolvency?: boolean; assertBlocked?: () => void }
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

const getSupplyInputBalanceValue = ({ type, isMocked = false }: SupplyInputOptions) =>
  cy.get(
    `[data-testid="supply-${type}-input"] [data-testid="balance-value"]`,
    TIMEOUTS[getTimeoutCategory('tenderly', 'balances', isMocked)],
  )

export const getSupplyInputBalanceValueAttr = ({ type, isMocked = false }: SupplyInputOptions) =>
  getSupplyInputBalanceValue({ type, isMocked }).invoke(
    TIMEOUTS[getTimeoutCategory('tenderly', 'balances', isMocked)],
    'attr',
    'data-value',
  )

export const selectMaxSupplyInput = ({ type, isMocked = false }: SupplyInputOptions) => {
  getSupplyInputBalanceValue({ type, isMocked })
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

export const submitSupplyForm = ({
  form,
  isMocked = false,
  confirmLowSolvency = false,
  assertBlocked,
  ...toastOptions
}: SupplySubmitOptions & ToastOptions & { form: SupplyActionType }) =>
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
    getTimeoutCategory('tenderly', 'submit', isMocked),
  )

export const checkSupplySubmitButtonText = ({
  type,
  buttonText,
  isMocked = false,
}: SupplyInputOptions & { buttonText: string }) =>
  cy
    .get(
      `[data-testid="supply-${type}-submit-button"]`,
      TIMEOUTS[getTimeoutCategory('tenderly', 'allowance', isMocked)],
    )
    .should('have.text', buttonText)

export const checkSupplyActionInfoValues = ({
  supplyApy,
  prevSupplyApy,
  vaultShares,
  prevVaultShares,
  suppliedAssets,
  prevSuppliedAssets,
  supplyApr = 0,
  symbol,
  hasApi = true,
  isMocked = false,
}: {
  supplyApy?: string
  prevSupplyApy?: string
  vaultShares?: string
  prevVaultShares?: string
  suppliedAssets?: string
  prevSuppliedAssets?: string
  supplyApr?: number
  symbol?: string
  hasApi?: boolean
  isMocked?: boolean
}) => {
  cy.get('[data-testid="supply-action-info-list"]').should('be.visible')
  const category = getTimeoutCategory('tenderly', 'simulation', isMocked)
  const checkPrevious = (name: string, previous: string, future: string | undefined) =>
    previous === future
      ? getActionInfo(name, category, 'previous').should('not.exist')
      : getActionValue(name, category, 'previous').should('equal', previous)

  if (supplyApy != null) {
    getActionValue('supply-apy', getTimeoutCategory('tenderly', 'simulation', isMocked)).should(
      'equal',
      formatNumber(supplyApy as Decimal, 'percent.rate'),
    )
  }
  if (prevSupplyApy != null) {
    checkPrevious(
      'supply-apy',
      formatNumber(prevSupplyApy as Decimal, 'percent.rate'),
      maybe(supplyApy, value => formatNumber(value as Decimal, 'percent.rate')),
    )
  }
  if (vaultShares != null) {
    getActionValue('supply-vault-shares', getTimeoutCategory('tenderly', 'simulation', isMocked)).should(
      'equal',
      formatNumber(vaultShares as Decimal, { abbreviate: true }),
    )
  }
  if (prevVaultShares != null) {
    checkPrevious(
      'supply-vault-shares',
      formatNumber(prevVaultShares as Decimal, { abbreviate: true }),
      maybe(vaultShares, value => formatNumber(value as Decimal, { abbreviate: true })),
    )
  }
  if (suppliedAssets != null) {
    getActionValue('supply-amount', getTimeoutCategory('tenderly', 'simulation', isMocked)).should(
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
      checkPrevious(
        'supply-amount',
        formatNumber(prevSuppliedAssets as Decimal, { abbreviate: false }),
        maybe(suppliedAssets, value => formatNumber(value as Decimal, { abbreviate: false })),
      )
    }
  }
  if (symbol) {
    getActionValue('supply-amount', getTimeoutCategory('tenderly', 'simulation', isMocked), 'right').should(
      'contain',
      symbol,
    )
  }

  checkEstimatedTxCostValue({ hasValue: hasApi, category: getTimeoutCategory('tenderly', 'simulation', isMocked) })
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
}

export const checkSupplyAlert = (testId: string) => {
  cy.get(`[data-testid="${testId}"]`).should('be.visible')
}

/**
 * Check the current supplied amount after a supply action.
 */
export function checkCurrentSuppliedAmount(expectedAmount: Decimal, isMocked = false) {
  const expected = formatNumber(expectedAmount, 'token.amount')
  getActionValue('supply-amount', getTimeoutCategory('tenderly', 'simulation', isMocked)).should('equal', expected)
  getActionInfo('supply-amount', getTimeoutCategory('tenderly', 'simulation', isMocked), 'previous').should('not.exist')
}

/**
 * Check the current staked vault shares and supplied amount after a stake/unstake action.
 */
export function checkCurrentStakedAmount({
  expectedAmountSupplied,
  isMocked = false,
}: {
  expectedAmountSupplied: Decimal
  isMocked?: boolean
}) {
  if (+expectedAmountSupplied) {
    getActionValue('supply-vault-shares', getTimeoutCategory('tenderly', 'simulation', isMocked)).should(
      'match',
      DECIMAL_REGEX,
    )
  } else {
    getActionValue('supply-vault-shares', getTimeoutCategory('tenderly', 'simulation', isMocked)).should('equal', '0')
  }
  getActionInfo('supply-vault-shares', getTimeoutCategory('tenderly', 'simulation', isMocked), 'previous').should(
    'not.exist',
  )

  const expectedAmount = formatNumber(expectedAmountSupplied, 'token.amount')
  getActionValue('supply-amount', getTimeoutCategory('tenderly', 'simulation', isMocked)).should(
    'equal',
    expectedAmount,
  )
  getActionInfo('supply-amount', getTimeoutCategory('tenderly', 'simulation', isMocked), 'previous').should('not.exist')
}
