import { zeroAddress } from 'viem'
import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import {
  checkLoanDetailsLoaded,
  submitCreateLoanForm,
  writeCreateLoanForm,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { checkRouteBlocked } from '@cy/support/helpers/llamalend/forms/loan-form.helpers'
import {
  getLeverageType,
  hasCalldataLimit,
  LOAN_KIND_NAMES,
  needsControllerApproval,
  pickKinds,
} from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { type MockedOptions, setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import {
  ZAP_V2_LEGACY_LIMIT_CALLDATA,
  ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
} from '@cy/support/helpers/llamalend/scenario/mocked/llama-api.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'

const leverageKinds = LOAN_KIND_NAMES.filter(kind => getLeverageType(kind))

const testCases: (MockedOptions<'create-loan'> & { title: string })[] = [
  ...[
    { approved: false, title: 'fills, approves, and submits' },
    { approved: true, title: 'fills and submits' },
  ].flatMap(row => pickKinds(LOAN_KIND_NAMES).map(kind => ({ ...row, kind }))),
  ...[
    { approved: false, title: 'fills, approves, and submits with leverage' },
    { approved: true, title: 'fills and submits with leverage' },
  ].flatMap(row => pickKinds(leverageKinds).map(kind => ({ ...row, kind, withLeverage: true }))),
  // the delegation zaps have no legacy calldata limit
  ...pickKinds(LOAN_KIND_NAMES.filter(needsControllerApproval)).map(kind => ({
    kind,
    withLeverage: true,
    approved: false,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
    title: 'approves delegation and creates a leveraged loan with oversized calldata',
  })),
  ...pickKinds(LOAN_KIND_NAMES.filter(hasCalldataLimit)).flatMap(kind => [
    {
      kind,
      withLeverage: true,
      routeCalldata: ZAP_V2_LEGACY_LIMIT_CALLDATA,
      title: 'submits calldata at the size limit',
    },
    {
      kind,
      withLeverage: true,
      routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
      outcome: 'blocked' as const,
      title: 'warns and blocks calldata above the size limit',
    },
  ]),
]

describe('CreateLoanForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ title, ...options }) => {
    it(`${options.kind}: ${title}`, () => {
      const scenario = setupMockedScenario('create-loan', options)
      cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

      writeCreateLoanForm(scenario, scenario.inputs)
      if (scenario.outcome === 'blocked') return checkRouteBlocked('create-loan')
      checkLoanDetailsLoaded(scenario, scenario.details)

      cy.then(scenario.assert.beforeSubmit)
      submitCreateLoanForm(scenario).then(scenario.assert.afterSubmit)
    })
  })

  // the leverage allowlist check is the same for every kind, the mock only sets the lend controller
  pickKinds(['LendZap']).forEach(kind =>
    it(`${kind}: hides leverage for an unlisted ZapV2 market`, () => {
      const scenario = setupMockedScenario('create-loan', { kind, withLeverage: true })
      Object.assign((scenario.market as LendMarketTemplate).addresses, { controller: zeroAddress })
      cy.intercept('GET', '**/api/router/v1/routes*').as('routerRoutes')

      cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

      cy.get('[data-testid="leverage-checkbox"]').should('not.exist')
      cy.get('@routerRoutes.all').should('have.length', 0)
    }),
  )
})
