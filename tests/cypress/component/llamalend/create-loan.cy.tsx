import {
  checkLoanDetailsLoaded,
  submitCreateLoanForm,
  writeCreateLoanForm,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { checkLoanSubmitButton, checkRouteBlocked } from '@cy/support/helpers/llamalend/forms/loan-form.helpers'
import {
  getLeverageType,
  hasCalldataLimit,
  LOAN_KIND_NAMES,
  needsControllerApproval,
  pickKinds,
} from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { type MockedTestCase, setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import {
  ZAP_V2_LEGACY_LIMIT_CALLDATA,
  ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
} from '@cy/support/helpers/llamalend/scenario/mocked/llama-api.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'

const leverageKinds = LOAN_KIND_NAMES.filter(kind => getLeverageType(kind))

type TestCase = MockedTestCase<'create-loan'> & ({ outcome?: 'submits'; buttonText: string } | { outcome: 'blocked' })

const VARIANTS = [
  { approved: true, title: 'fills and submits', buttonText: 'Borrow' },
  { approved: false, title: 'fills, approves, and submits', buttonText: 'Approve & Borrow' },
]

const testCases: TestCase[] = [
  ...VARIANTS.flatMap(variant => pickKinds(LOAN_KIND_NAMES).map(kind => ({ ...variant, kind }))),
  ...VARIANTS.flatMap(variant =>
    pickKinds(leverageKinds).map(kind => ({
      ...variant,
      kind,
      withLeverage: true,
      title: `${variant.title} with leverage`,
    })),
  ),
  // the delegation zaps have no legacy calldata limit
  ...pickKinds(LOAN_KIND_NAMES.filter(needsControllerApproval)).map(kind => ({
    kind,
    withLeverage: true,
    approved: false,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
    title: 'approves delegation and creates a leveraged loan with oversized calldata',
    buttonText: 'Approve & Borrow',
  })),
  ...pickKinds(LOAN_KIND_NAMES.filter(hasCalldataLimit)).flatMap(kind => [
    {
      kind,
      withLeverage: true,
      routeCalldata: ZAP_V2_LEGACY_LIMIT_CALLDATA,
      title: 'submits calldata at the size limit',
      buttonText: 'Borrow',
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

  testCases.forEach(testCase => {
    it(`${testCase.kind}: ${testCase.title}`, () => {
      const scenario = setupMockedScenario('create-loan', testCase)
      cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

      writeCreateLoanForm(scenario, scenario.inputs)
      if (testCase.outcome === 'blocked') return checkRouteBlocked('create-loan')
      checkLoanSubmitButton('create-loan', testCase.buttonText)
      checkLoanDetailsLoaded(scenario, scenario.details)

      cy.then(scenario.assert.beforeSubmit)
      submitCreateLoanForm(scenario).then(scenario.assert.afterSubmit)
    })
  })
})
