import { getTokens } from '@/llamalend/llama.utils'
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
} from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { seedCrvUsdBalance } from '@cy/support/helpers/llamalend/query-cache.helpers'
import { type MockedOptions, setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA } from '@cy/support/helpers/llamalend/scenario/mocked/llama-api.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { CRVUSD_ADDRESS } from '@evm-ui/utils'

const canRepayFromCollateral = (kind: LoanKind) => !!getRepayFromCollateral(kind)

const testCases: (MockedOptions<'repay'> & { title: string; buttonText: string })[] = [
  ...LOAN_KIND_NAMES.flatMap(kind => [
    { kind, approved: true, title: 'fills and submits (already approved)', buttonText: 'Repay' },
    { kind, approved: false, title: 'fills, approves, and submits', buttonText: 'Approve & Repay' },
    { kind, full: true, approved: true, title: 'repays in full and closes', buttonText: 'Repay & Close Position' },
    {
      kind,
      full: true,
      approved: false,
      title: 'approves, repays in full and closes',
      buttonText: 'Approve, Repay & Close Position',
    },
  ]),
  // repaying from the position collateral needs no token approval
  ...LOAN_KIND_NAMES.filter(canRepayFromCollateral).map(kind => ({
    kind,
    repayFrom: 'collateral' as const,
    title: 'repays from the position collateral',
    buttonText: 'Repay from Position',
  })),
  // the delegation zaps have no legacy calldata limit
  ...LOAN_KIND_NAMES.filter(needsControllerApproval).map(kind => ({
    kind,
    repayFrom: 'collateral' as const,
    controllerApproved: false,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
    title: 'approves delegation and repays from the position with oversized calldata',
    buttonText: 'Approve & Repay from Position',
  })),
]

describe('RepayForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ title, buttonText, ...options }) => {
    it(`${options.kind}: ${title}`, () => {
      const scenario = setupMockedScenario('repay', options)
      const { borrow, collateral, currentDebt, futureDebt, implementation, market, assert } = scenario
      const fromCollateral = options.repayFrom === 'collateral'
      const { collateralToken } = getTokens(market)
      const token = fromCollateral
        ? { symbol: collateralToken.symbol, tokenAddress: collateralToken.address }
        : { symbol: 'crvUSD', tokenAddress: CRVUSD_ADDRESS }

      seedCrvUsdBalance({ chainId: scenario.chainId, addresses: [TEST_ADDRESS], min: borrow })

      cy.mount(<LlamalendFormTest scenario={scenario} form="repay" />)

      selectRepayToken({ ...token, hasRepayTokenDropdown: canRepayFromCollateral(options.kind) })
      writeRepayLoanForm(scenario, {
        amount: fromCollateral ? collateral : borrow,
        waitForRoutes: implementation === 'zapV2',
      })
      cy.get('[data-testid="repay-submit-button"]').should('be.enabled').and('have.text', buttonText)
      checkRepayDetailsLoaded(scenario, {
        debt: { current: currentDebt, future: futureDebt, symbol: 'crvUSD' },
        // the legacy mint deleverage has no leverage value, so it shows no leverage details
        leverageEnabled: implementation === 'zapV2',
        closesPosition: !!options.full,
      })

      cy.then(assert.beforeSubmit)
      submitRepayForm(scenario).then(assert.afterSubmit)
    })
  })

  LOAN_KIND_NAMES.filter(hasCalldataLimit).forEach(kind => {
    it(`${kind}: warns and blocks calldata above the size limit`, () => {
      const scenario = setupMockedScenario('repay', {
        kind,
        repayFrom: 'collateral',
        routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
      })
      const { collateralToken } = getTokens(scenario.market)
      cy.mount(<LlamalendFormTest scenario={scenario} form="repay" />)

      selectRepayToken({
        symbol: collateralToken.symbol,
        tokenAddress: collateralToken.address,
        hasRepayTokenDropdown: true,
      })
      writeRepayLoanForm(scenario, { amount: scenario.collateral })
      cy.wait('@routerRoutes', TIMEOUTS['mock.router.routes'])
      cy.get('[data-testid="loan-form-error-routeId"]').should('be.visible')
      cy.get('[data-testid="repay-submit-button"]').should('be.disabled')
    })
  })
})
