import {
  checkBorrowMoreDetailsLoaded,
  submitBorrowMoreForm,
  writeBorrowMoreForm,
} from '@cy/support/helpers/llamalend/forms/borrow-more.helpers'
import { checkLoanSubmitButton, checkRouteBlocked } from '@cy/support/helpers/llamalend/forms/loan-form.helpers'
import {
  hasCalldataLimit,
  isLeveragedBorrowMoreSupported,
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

type TestCase = MockedTestCase<'borrow-more'> & ({ isBlocked?: false; buttonText: string } | { isBlocked: true })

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
  ...VARIANTS.flatMap(variant => pickLoanKinds(LOAN_KIND_NAMES).map(kind => ({ ...variant, kind }))),
  ...VARIANTS.flatMap(variant =>
    pickLoanKinds(LOAN_KIND_NAMES.filter(isLeveragedBorrowMoreSupported)).map(kind => ({
      ...variant,
      kind,
      leverageEnabled: true,
      title: `${variant.title} with leverage`,
    })),
  ),
  // the delegated zaps have no non-delegated calldata limit
  ...pickLoanKinds(LOAN_KIND_NAMES.filter(needsControllerApproval)).map(kind => ({
    kind,
    title: 'approves the controller and borrows more with oversized calldata',
    buttonText: 'Approve & Borrow More',
    leverageEnabled: true,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_NON_DELEGATED_LIMIT_CALLDATA,
  })),
  ...pickLoanKinds(LOAN_KIND_NAMES.filter(hasCalldataLimit)).flatMap(kind => [
    {
      kind,
      title: 'submits calldata at the size limit',
      buttonText: 'Borrow More',
      leverageEnabled: true,
      routeCalldata: ZAP_V2_NON_DELEGATED_LIMIT_CALLDATA,
    },
    {
      kind,
      title: 'warns and blocks calldata above the size limit',
      leverageEnabled: true,
      routeCalldata: ZAP_V2_OVER_NON_DELEGATED_LIMIT_CALLDATA,
      isBlocked: true as const,
    },
  ]),
]

describe('BorrowMoreForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(testCase => {
    it(`${testCase.kind}: ${testCase.title}`, () => {
      const scenario = setupMockedScenario('borrow-more', testCase)
      cy.mount(<LlamalendFormTest scenario={scenario} form="borrow-more" />)

      writeBorrowMoreForm(scenario, scenario.inputs)
      if (testCase.isBlocked) return checkRouteBlocked('borrow-more')
      checkLoanSubmitButton('borrow-more', testCase.buttonText)
      checkBorrowMoreDetailsLoaded(scenario, scenario.details)

      cy.then(scenario.assert.beforeSubmit)
      submitBorrowMoreForm(scenario).then(scenario.assert.afterSubmit)
    })
  })
})
