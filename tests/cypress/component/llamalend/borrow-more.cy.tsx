import { oneDecimal } from '@cy/support/generators'
import {
  checkBorrowMoreDetailsLoaded,
  submitBorrowMoreForm,
  writeBorrowMoreForm,
} from '@cy/support/helpers/llamalend/forms/borrow-more.helpers'
import {
  hasCalldataLimit,
  hasLeveragedBorrowMore,
  LOAN_KIND_NAMES,
  needsControllerApproval,
} from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { type MockedOptions, setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA } from '@cy/support/helpers/llamalend/scenario/mocked/llama-api.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'

type TestCase = Omit<MockedOptions<'borrow-more'>, 'collateral'> & {
  title: string
  withCollateral: boolean
  buttonText: string
}

const VARIANTS = [
  { approved: true, title: 'fills and submits (already approved)', withCollateral: false, buttonText: 'Borrow More' },
  {
    approved: false,
    title: 'fills, approves, and submits',
    withCollateral: false,
    buttonText: 'Approve & Borrow More',
  },
  { approved: true, title: 'fills with collateral and submits', withCollateral: true, buttonText: 'Add & Borrow More' },
  {
    approved: false,
    title: 'fills with collateral, approves and submits',
    withCollateral: true,
    buttonText: 'Approve, Add & Borrow More',
  },
]

const testCases: TestCase[] = [
  ...LOAN_KIND_NAMES.flatMap(kind => VARIANTS.map(variant => ({ ...variant, kind }))),
  ...LOAN_KIND_NAMES.filter(hasLeveragedBorrowMore).flatMap(kind =>
    VARIANTS.map(variant => ({ ...variant, kind, withLeverage: true, title: `${variant.title} with leverage` })),
  ),
  // the delegation zaps have no legacy calldata limit
  ...LOAN_KIND_NAMES.filter(needsControllerApproval).map(kind => ({
    kind,
    title: 'approves delegation and borrows more with oversized calldata',
    approved: true,
    withCollateral: false,
    buttonText: 'Approve & Borrow More',
    withLeverage: true,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
  })),
]

describe('BorrowMoreForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ title, withCollateral, buttonText, ...options }) => {
    it(`${options.kind}: ${title}`, () => {
      const userCollateral = withCollateral ? oneDecimal(0.01, 0.5, 3) : undefined
      const scenario = setupMockedScenario('borrow-more', { ...options, collateral: userCollateral })
      const { borrow, expectedCurrentDebt, expectedFutureDebt, assert } = scenario
      const leverageEnabled = !!options.withLeverage

      cy.mount(<LlamalendFormTest scenario={scenario} form="borrow-more" />)
      writeBorrowMoreForm(scenario, {
        debt: borrow,
        userCollateral,
        hasBorrowMoreLeverage: hasLeveragedBorrowMore(options.kind),
        leverageEnabled,
        waitForRoutes: leverageEnabled,
      })
      // enabled once the debounced inputs apply, so the details below are for the typed values
      cy.get('[data-testid="borrow-more-submit-button"]').should('be.enabled').and('have.text', buttonText)
      checkBorrowMoreDetailsLoaded(scenario, {
        expectedCurrentDebt,
        expectedFutureDebt,
        leverageEnabled,
        borrowedSymbol: 'crvUSD',
      })
      cy.then(assert.beforeSubmit)
      submitBorrowMoreForm(scenario).then(assert.afterSubmit)
    })
  })

  LOAN_KIND_NAMES.filter(hasCalldataLimit).forEach(kind => {
    it(`${kind}: warns and blocks calldata above the size limit`, () => {
      const scenario = setupMockedScenario('borrow-more', {
        kind,
        withLeverage: true,
        routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
      })
      cy.mount(<LlamalendFormTest scenario={scenario} form="borrow-more" />)

      writeBorrowMoreForm(scenario, { debt: scenario.borrow, hasBorrowMoreLeverage: true, leverageEnabled: true })
      cy.wait('@routerRoutes', TIMEOUTS['mock.router.routes'])
      cy.get('[data-testid="loan-form-error-routeId"]').should('be.visible')
      cy.get('[data-testid="borrow-more-submit-button"]').should('be.disabled')
    })
  })
})
