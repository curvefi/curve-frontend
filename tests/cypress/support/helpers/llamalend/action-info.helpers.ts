import { TIMEOUTS, type TimeoutCategory } from '@cy/support/timeout-categories'
import { closeTo } from '@cy/support/ui'
import { type Decimal, DECIMAL_REGEX as FULL_DECIMAL_REGEX } from '@primitives/decimal.utils'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { notFalsy } from '@primitives/objects.utils'
import { decimalEqual, ZERO } from '@ui/lib/decimal'
import { type FormScenario, getScenarioTimeout } from './scenario/types'

type ActionInfoField = 'previous' | 'left' | 'right' | 'value'
export const getActionInfo = (name: string, category: TimeoutCategory, field: ActionInfoField = 'value') =>
  cy.get(`[data-testid="${notFalsy(name, field).join('-')}"]`, TIMEOUTS[category])

export const DECIMAL_REGEX = new RegExp(FULL_DECIMAL_REGEX.source.slice(1, -1)) // remove the start and end anchors
export const DECIMAL_RANGE_REGEX = new RegExp([DECIMAL_REGEX.source, DECIMAL_REGEX.source].join(' - '))

/** Reads the value once it has loaded: while loading, the future value shows the current one under a skeleton */
export const getActionValue = (name: string, category: TimeoutCategory, field?: ActionInfoField) =>
  getActionInfo(name, category, field)
    .not('.MuiSkeleton-root *', TIMEOUTS[category])
    .invoke(TIMEOUTS[category], 'attr', 'data-value')

/** Extract plain decimal tokens with comma grouping; abbreviated values are unsupported. */
const extractDecimalValues = (text: string) =>
  text
    .replaceAll(',', '')
    .split(/\s+/)
    .filter(value => FULL_DECIMAL_REGEX.test(value)) as Decimal[]

/** Read a numeric value by position: valueIndex 1 selects "0.98" in "1 USDZ = 0.98 USDX". */
export const getActionDecimal = (
  name: string,
  category: TimeoutCategory,
  { valueIndex = 0 }: { valueIndex?: number } = {},
) =>
  getActionValue(name, category)
    .should(value => {
      expect(value, `${name} text`).to.be.a('string')
      expect(
        extractDecimalValues(value!)[valueIndex],
        `${name}: numeric value #${valueIndex + 1} in "${value}"`,
      ).to.be.a('string')
    })
    .then(value => extractDecimalValues(value!)[valueIndex])

export const getMetricValue = (name: string, category: TimeoutCategory) =>
  cy.get(`[data-testid="${name}-value"]`, TIMEOUTS[category]).invoke(TIMEOUTS[category], 'attr', 'data-value')

export const checkEstimatedTxCost = ({
  hasValue = true,
  name = 'estimated-tx-cost',
  category,
}: {
  hasValue?: boolean
  name?: string
  category: TimeoutCategory
}) =>
  hasValue
    ? getActionValue(name, category).should('include', '$')
    : getActionValue(name, category).should('be.undefined')

export type DebtCheck = {
  current: Decimal
  future: Decimal
  symbol: string
  /** How far the future debt can be from `future`, for example when a swap decides it */
  futureTolerance?: Decimal
}

/**
 * Checks the current and future debt values, and that the symbol is displayed correctly.
 */
export const checkDebt = (scenario: FormScenario, { current, future, symbol, futureTolerance }: DebtCheck) => {
  const category = getScenarioTimeout(scenario, 'simulation')
  getActionValue('borrow-debt', category).should(
    futureTolerance
      ? closeTo(Number(future), Number(futureTolerance))
      : value => expect(value).to.equal(formatNumber(future, 'token.amount')),
  )
  getActionValue('borrow-debt', category, 'right').should('contain', symbol)
  getActionValue('borrow-debt', category, 'previous').should('equal', formatNumber(current, 'token.amount'))
  if (scenario.hasApi) {
    if (decimalEqual(future, ZERO)) getActionValue('borrow-ltv', category).should('equal', UNAVAILABLE_NOTATION)
    else getActionValue('borrow-ltv', category).should('include', '%')
    getActionValue('borrow-ltv', category, 'previous').should('include', '%')
  }
}

/**
 * Checks that the current debt is as expected, and future value is displayed.
 */
export const checkCurrentDebt = (scenario: FormScenario, expectedCurrentDebt: Decimal) => {
  const category = getScenarioTimeout(scenario, 'simulation')
  getActionInfo('borrow-debt', category).should('be.visible')
  const expected = formatNumber(expectedCurrentDebt, 'token.amount')
  getActionValue('borrow-debt', category).should('equal', expected)
  getActionValue('borrow-debt', category, 'previous').should('equal', expected)
}

/** Sets a custom slippage through the form's slippage settings */
export const setSlippage = (slippage: Decimal) => {
  cy.get('[data-testid="slippage-settings-button"]').click()
  cy.get('[data-testid="slippage-input"] input').clear().type(slippage)
  cy.get('[data-testid="slippage-save-button"]').click()
  getActionValue('borrow-slippage', 'ui.render').should('equal', formatNumber(slippage, 'percent.rate'))
}

export function touchInput(getInputFn: () => Cypress.Chainable) {
  getInputFn().should('have.value', '')
  getInputFn().type('0')
  getInputFn().blur()
}
