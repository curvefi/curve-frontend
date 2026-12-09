import { type Hex, zeroAddress } from 'viem'
import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import {
  checkLoanDetailsLoaded,
  submitCreateLoanForm,
  writeCreateLoanForm,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import {
  getLeverageType,
  hasCalldataLimit,
  LOAN_KIND_NAMES,
  needsControllerApproval,
} from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { type MockedOptions, setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA } from '@cy/support/helpers/llamalend/scenario/mocked/llama-api.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'

const ROUTE_ERROR = '[data-testid="loan-form-error-routeId"]'
const routerCalldataOfSize = (bytes: number): Hex => `0x${'00'.repeat(bytes)}`

const leverageKinds = LOAN_KIND_NAMES.filter(kind => getLeverageType(kind))

const testCases: (MockedOptions<'create-loan'> & { title: string })[] = [
  ...LOAN_KIND_NAMES.flatMap(kind => [
    { kind, approved: false, title: 'fills, approves, and submits' },
    { kind, approved: true, title: 'fills and submits' },
  ]),
  ...leverageKinds.flatMap(kind => [
    { kind, withLeverage: true, approved: false, title: 'fills, approves, and submits with leverage' },
    { kind, withLeverage: true, approved: true, title: 'fills and submits with leverage' },
  ]),
  // the delegation zaps have no legacy calldata limit
  ...LOAN_KIND_NAMES.filter(needsControllerApproval).map(kind => ({
    kind,
    withLeverage: true,
    approved: false,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
    title: 'approves delegation and creates a leveraged loan with oversized calldata',
  })),
]

describe('CreateLoanForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ title, ...options }) => {
    it(`${options.kind}: ${title}`, () => {
      const scenario = setupMockedScenario('create-loan', options)
      const { borrow, collateral, implementation, assert } = scenario
      const leverageEnabled = implementation !== 'unleveraged'

      cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

      writeCreateLoanForm(scenario, {
        collateral,
        borrow,
        leverageEnabled,
        hasLeverage: !!getLeverageType(options.kind),
        waitForRoutes: implementation === 'zapV2',
      })
      checkLoanDetailsLoaded(scenario, { leverageEnabled })

      cy.then(assert.beforeSubmit)
      submitCreateLoanForm(scenario).then(assert.afterSubmit)
    })
  })

  LOAN_KIND_NAMES.filter(hasCalldataLimit).forEach(kind => {
    it(`${kind}: accepts calldata at the size limit`, () => {
      const scenario = setupMockedScenario('create-loan', {
        kind,
        withLeverage: true,
        routeCalldata: routerCalldataOfSize(9_400),
      })
      const { borrow, collateral } = scenario
      cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

      writeCreateLoanForm(scenario, {
        collateral,
        borrow,
        leverageEnabled: true,
        hasLeverage: true,
        waitForRoutes: true,
      })
      cy.get(ROUTE_ERROR).should('not.exist')
    })

    it(`${kind}: warns and blocks calldata above the size limit`, () => {
      const scenario = setupMockedScenario('create-loan', {
        kind,
        withLeverage: true,
        routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
      })
      const { borrow, collateral } = scenario
      cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

      writeCreateLoanForm(scenario, { collateral, borrow, leverageEnabled: true, hasLeverage: true })
      cy.wait('@routerRoutes', TIMEOUTS['mock.router.routes'])
      cy.get(ROUTE_ERROR).should('be.visible')
      cy.get('[data-testid="create-loan-submit-button"]').should('be.disabled')
    })
  })

  it('hides leverage for an unlisted ZapV2 market', () => {
    const scenario = setupMockedScenario('create-loan', { kind: 'LendZap', withLeverage: true })
    Object.assign((scenario.market as LendMarketTemplate).addresses, { controller: zeroAddress })
    cy.intercept('GET', '**/api/router/v1/routes*').as('routerRoutes')

    cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

    cy.get('[data-testid="leverage-checkbox"]').should('not.exist')
    cy.get('@routerRoutes.all').should('have.length', 0)
  })
})
