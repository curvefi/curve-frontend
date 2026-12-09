import { checkRouteBlocked } from '@cy/support/helpers/llamalend/forms/loan-form.helpers'
import {
  checkRepayDetailsLoaded,
  selectRepayToken,
  submitRepayForm,
  writeRepayLoanForm,
} from '@cy/support/helpers/llamalend/forms/repay.helpers'
import {
  getRepayFromCollateral,
  hasCalldataLimit,
  LOAN_KIND_NAMES,
  type LoanKind,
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

const canRepayFromCollateral = (kind: LoanKind) => !!getRepayFromCollateral(kind)

/** The submit button label is only checked when the form can submit */
type TestCase = MockedOptions<'repay'> & { title: string } & (
    { outcome?: 'submits'; buttonText: string } | { outcome: 'blocked' }
  )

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
  ].flatMap(row => pickKinds(LOAN_KIND_NAMES).map(kind => ({ ...row, kind }))),
  // repaying from the position collateral needs no token approval, and a full repay sells it through the zap too
  ...[
    { title: 'repays from the position collateral', buttonText: 'Repay from Position' },
    {
      full: true,
      title: 'repays in full from the position collateral and closes',
      buttonText: 'Repay & Close Position',
    },
  ].flatMap(row =>
    pickKinds(LOAN_KIND_NAMES.filter(canRepayFromCollateral)).map(kind => ({
      ...row,
      kind,
      repayFrom: 'collateral' as const,
    })),
  ),
  // the delegation zaps have no legacy calldata limit
  ...pickKinds(LOAN_KIND_NAMES.filter(needsControllerApproval)).map(kind => ({
    kind,
    repayFrom: 'collateral' as const,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
    title: 'approves delegation and repays from the position with oversized calldata',
    buttonText: 'Approve & Repay from Position',
  })),
  ...pickKinds(LOAN_KIND_NAMES.filter(hasCalldataLimit)).flatMap(kind => [
    {
      kind,
      repayFrom: 'collateral' as const,
      routeCalldata: ZAP_V2_LEGACY_LIMIT_CALLDATA,
      title: 'submits calldata at the size limit',
      buttonText: 'Repay from Position',
    },
    {
      kind,
      repayFrom: 'collateral' as const,
      routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
      outcome: 'blocked' as const,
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
      if (testCase.outcome === 'blocked') return checkRouteBlocked('repay')
      cy.get('[data-testid="repay-submit-button"]').should('be.enabled').and('have.text', testCase.buttonText)
      checkRepayDetailsLoaded(scenario, scenario.details)

      cy.then(scenario.assert.beforeSubmit)
      submitRepayForm(scenario).then(scenario.assert.afterSubmit)
    })
  })
})
