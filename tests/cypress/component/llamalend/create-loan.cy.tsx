import { zeroAddress } from 'viem'
import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import {
  checkLoanDetailsLoaded,
  submitCreateLoanForm,
  writeCreateLoanForm,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import {
  DEFAULT_CONTROLLER_APPROVAL_TEST_CASE,
  ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
} from '@cy/support/helpers/llamalend/scenario/mocked/llama-api.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { MarketVersion } from '@evm-ui/types/market'

const CHAIN_ID = 1

const testCases = [
  ...[
    { ...DEFAULT_CONTROLLER_APPROVAL_TEST_CASE, approved: false, title: 'fills, approves, and submits' },
    { ...DEFAULT_CONTROLLER_APPROVAL_TEST_CASE, approved: true, title: 'fills and submits' },
  ].flatMap(testCase => [
    { ...testCase, hasLeverage: false, leverageEnabled: false },
    { ...testCase, title: `${testCase.title} with leverage`, hasLeverage: true, leverageEnabled: true },
  ]),
  {
    title: 'approves delegation and creates an LLv2 loan with oversized calldata',
    approved: false,
    hasLeverage: true,
    leverageEnabled: true,
    controllerApproved: false,
    marketVersion: MarketVersion.v2,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
  },
]

describe('CreateLoanForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(
    ({ approved, hasLeverage, leverageEnabled, title, controllerApproved = true, marketVersion, routeCalldata }) => {
      it(title, () => {
        const scenario = setupMockedScenario('create-loan', {
          chainId: CHAIN_ID,
          presetRange: 50,
          approved,
          leverage: hasLeverage,
          controllerApproved,
          marketVersion,
          routeCalldata,
        })
        const { borrow, collateral, assert } = scenario

        cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

        writeCreateLoanForm(scenario, {
          collateral,
          borrow,
          leverageEnabled,
          hasLeverage,
          waitForRoutes: leverageEnabled,
        })
        checkLoanDetailsLoaded(scenario, { leverageEnabled, controllerApproved })

        cy.then(assert.beforeSubmit)
        submitCreateLoanForm(scenario, { controllerApproved }).then(assert.afterSubmit)
      })
    },
  )

  it('hides leverage for an unlisted ZapV2 market', () => {
    const scenario = setupMockedScenario('create-loan', {
      chainId: CHAIN_ID,
      presetRange: 50,
      approved: true,
      leverage: true,
    })
    Object.assign((scenario.market as LendMarketTemplate).addresses, { controller: zeroAddress })
    cy.intercept('GET', '**/api/router/v1/routes*').as('routerRoutes')

    cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

    cy.get('[data-testid="leverage-checkbox"]').should('not.exist')
    cy.get('@routerRoutes.all').should('have.length', 0)
  })
})
