import {
  checkLoanDetailsLoaded,
  submitCreateLoanForm,
  writeCreateLoanForm,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { checkLoanSubmitButton, checkRouteBlocked } from '@cy/support/helpers/llamalend/forms/loan-form.helpers'
import {
  getZapType,
  hasCalldataLimit,
  LOAN_KIND_NAMES,
  needsControllerApproval,
} from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { pickLoanKinds } from '@cy/support/helpers/llamalend/markets.utils'
import { type MockedTestCase, setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import {
  ZAP_V2_NON_DELEGATED_LIMIT_CALLDATA,
  ZAP_V2_OVER_NON_DELEGATED_LIMIT_CALLDATA,
} from '@cy/support/helpers/llamalend/scenario/mocked/llama-api.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'

const leverageSupportedLoanKinds = LOAN_KIND_NAMES.filter(kind => getZapType(kind))

type TestCase = MockedTestCase<'create-loan'> & ({ isBlocked?: false; buttonText: string } | { isBlocked: true })

const VARIANTS = [
  { approved: true, title: 'fills and submits', buttonText: 'Borrow' },
  { approved: false, title: 'fills, approves, and submits', buttonText: 'Approve & Borrow' },
]

const testCases: TestCase[] = [
  ...VARIANTS.flatMap(variant => pickLoanKinds(LOAN_KIND_NAMES).map(kind => ({ ...variant, kind }))),
  ...VARIANTS.flatMap(variant =>
    pickLoanKinds(leverageSupportedLoanKinds).map(kind => ({
      ...variant,
      kind,
      leverageEnabled: true,
      title: `${variant.title} with leverage`,
    })),
  ),
  // the delegated zaps have no non-delegated calldata limit
  ...pickLoanKinds(LOAN_KIND_NAMES.filter(needsControllerApproval)).map(kind => ({
    kind,
    leverageEnabled: true,
    approved: false,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_NON_DELEGATED_LIMIT_CALLDATA,
    title: 'approves the controller and creates a leveraged loan with oversized calldata',
    buttonText: 'Approve & Borrow',
  })),
  ...pickLoanKinds(LOAN_KIND_NAMES.filter(hasCalldataLimit)).flatMap(kind => [
    {
      kind,
      leverageEnabled: true,
      routeCalldata: ZAP_V2_NON_DELEGATED_LIMIT_CALLDATA,
      title: 'submits calldata at the size limit',
      buttonText: 'Borrow',
    },
    {
      kind,
      leverageEnabled: true,
      routeCalldata: ZAP_V2_OVER_NON_DELEGATED_LIMIT_CALLDATA,
      isBlocked: true as const,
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
      if (testCase.isBlocked) return checkRouteBlocked('create-loan')
      checkLoanSubmitButton('create-loan', testCase.buttonText)
      checkLoanDetailsLoaded(scenario, scenario.details)

      cy.then(scenario.assert.beforeSubmit)
      submitCreateLoanForm(scenario).then(scenario.assert.afterSubmit)
    })
  })
})
