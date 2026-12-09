import {
  checkBorrowMoreDetailsLoaded,
  submitBorrowMoreForm,
  writeBorrowMoreForm,
} from '@cy/support/helpers/llamalend/forms/borrow-more.helpers'
import { checkRouteBlocked } from '@cy/support/helpers/llamalend/forms/loan-form.helpers'
import {
  hasCalldataLimit,
  hasLeveragedBorrowMore,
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

/** The submit button label is only checked when the form can submit */
type TestCase = MockedOptions<'borrow-more'> & { title: string } & (
    { outcome?: 'submits'; buttonText: string } | { outcome: 'blocked' }
  )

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
  ...VARIANTS.flatMap(variant => pickKinds(LOAN_KIND_NAMES).map(kind => ({ ...variant, kind }))),
  ...VARIANTS.flatMap(variant =>
    pickKinds(LOAN_KIND_NAMES.filter(hasLeveragedBorrowMore)).map(kind => ({
      ...variant,
      kind,
      withLeverage: true,
      title: `${variant.title} with leverage`,
    })),
  ),
  // the delegation zaps have no legacy calldata limit
  ...pickKinds(LOAN_KIND_NAMES.filter(needsControllerApproval)).map(kind => ({
    kind,
    title: 'approves delegation and borrows more with oversized calldata',
    buttonText: 'Approve & Borrow More',
    withLeverage: true,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
  })),
  ...pickKinds(LOAN_KIND_NAMES.filter(hasCalldataLimit)).flatMap(kind => [
    {
      kind,
      title: 'submits calldata at the size limit',
      buttonText: 'Borrow More',
      withLeverage: true,
      routeCalldata: ZAP_V2_LEGACY_LIMIT_CALLDATA,
    },
    {
      kind,
      title: 'warns and blocks calldata above the size limit',
      withLeverage: true,
      routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
      outcome: 'blocked' as const,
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
      if (testCase.outcome === 'blocked') return checkRouteBlocked('borrow-more')
      // enabled once the debounced inputs apply, so the details below are for the typed values
      cy.get('[data-testid="borrow-more-submit-button"]').should('be.enabled').and('have.text', testCase.buttonText)
      checkBorrowMoreDetailsLoaded(scenario, scenario.details)

      cy.then(scenario.assert.beforeSubmit)
      submitBorrowMoreForm(scenario).then(scenario.assert.afterSubmit)
    })
  })
})
