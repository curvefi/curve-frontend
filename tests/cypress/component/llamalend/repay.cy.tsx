import { checkLoanSubmitButton, checkRouteBlocked } from '@cy/support/helpers/llamalend/forms/loan-form.helpers'
import {
  checkRepayDetailsLoaded,
  selectRepayToken,
  submitRepayForm,
  writeRepayLoanForm,
} from '@cy/support/helpers/llamalend/forms/repay.helpers'
import {
  getRepayFromCollateralZap,
  hasCalldataLimit,
  LOAN_KIND_NAMES,
  type LoanKind,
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

const isRepayFromCollateralSupported = (kind: LoanKind) => !!getRepayFromCollateralZap(kind)

type TestCase = MockedTestCase<'repay'> & ({ isBlocked?: false; buttonText: string } | { isBlocked: true })

const testCases: TestCase[] = [
  ...[
    { approved: true, title: 'fills and submits (already approved)', buttonText: 'Repay' },
    { approved: false, title: 'fills, approves, and submits', buttonText: 'Approve & Repay' },
    { full: true, approved: true, title: 'repays in full and closes', buttonText: 'Repay & Close Position' },
    {
      full: true,
      approved: false,
      title: 'approves, repays in full and closes',
      buttonText: 'Approve, Repay & Close Position',
    },
  ].flatMap(row => pickLoanKinds(LOAN_KIND_NAMES).map(kind => ({ ...row, kind }))),
  // repaying from the position collateral needs no token approval, and a full repay sells it through the zap too
  ...[
    { title: 'repays from the position collateral', buttonText: 'Repay from Position' },
    {
      full: true,
      title: 'repays in full from the position collateral and closes',
      buttonText: 'Repay & Close Position',
    },
  ].flatMap(row =>
    pickLoanKinds(LOAN_KIND_NAMES.filter(isRepayFromCollateralSupported)).map(kind => ({
      ...row,
      kind,
      repayFrom: 'collateral' as const,
    })),
  ),
  // the delegated zaps have no non-delegated calldata limit
  ...pickLoanKinds(LOAN_KIND_NAMES.filter(needsControllerApproval)).map(kind => ({
    kind,
    repayFrom: 'collateral' as const,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_NON_DELEGATED_LIMIT_CALLDATA,
    title: 'approves the controller and repays from the position with oversized calldata',
    buttonText: 'Approve & Repay from Position',
  })),
  ...pickLoanKinds(LOAN_KIND_NAMES.filter(hasCalldataLimit)).flatMap(kind => [
    {
      kind,
      repayFrom: 'collateral' as const,
      routeCalldata: ZAP_V2_NON_DELEGATED_LIMIT_CALLDATA,
      title: 'submits calldata at the size limit',
      buttonText: 'Repay from Position',
    },
    {
      kind,
      repayFrom: 'collateral' as const,
      routeCalldata: ZAP_V2_OVER_NON_DELEGATED_LIMIT_CALLDATA,
      isBlocked: true as const,
      title: 'warns and blocks calldata above the size limit',
    },
  ]),
]

describe('RepayForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(testCase => {
    it(`${testCase.kind}: ${testCase.title}`, () => {
      const scenario = setupMockedScenario('repay', testCase)
      cy.mount(<LlamalendFormTest scenario={scenario} form="repay" />)

      selectRepayToken(scenario.repayToken)
      writeRepayLoanForm(scenario, scenario.inputs)
      if (testCase.isBlocked) return checkRouteBlocked('repay')
      checkLoanSubmitButton('repay', testCase.buttonText)
      checkRepayDetailsLoaded(scenario, scenario.details)

      cy.then(scenario.assert.beforeSubmit)
      submitRepayForm(scenario).then(scenario.assert.afterSubmit)
    })
  })
})
