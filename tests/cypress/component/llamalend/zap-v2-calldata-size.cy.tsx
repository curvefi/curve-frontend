import type { Hex } from 'viem'
import { getTokens } from '@/llamalend/llama.utils'
import { writeBorrowMoreForm } from '@cy/support/helpers/llamalend/forms/borrow-more.helpers'
import { writeCreateLoanForm } from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { selectRepayToken, writeRepayLoanForm } from '@cy/support/helpers/llamalend/forms/repay.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA } from '@cy/support/helpers/llamalend/scenario/mocked/llama-api.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'

const routerCalldataOfSize = (bytes: number): Hex => `0x${'00'.repeat(bytes)}`
const CHAIN_ID = 1
const ROUTE_ERROR = '[data-testid="loan-form-error-routeId"]'

const checkOversizedCalldataBlocked = (submitButtonTestId: string) => {
  cy.wait('@routerRoutes', TIMEOUTS['mock.router.routes'])
  cy.get(ROUTE_ERROR).should('be.visible')
  cy.get(`[data-testid="${submitButtonTestId}"]`).should('be.disabled')
}

describe('ZapV2 router calldata size', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  it('accepts calldata at the size limit', () => {
    const scenario = setupMockedScenario('create-loan', {
      chainId: CHAIN_ID,
      approved: true,
      leverage: true,
      routeCalldata: routerCalldataOfSize(9_400),
    })
    const { borrow, collateral } = scenario
    cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

    writeCreateLoanForm(scenario, { collateral, borrow, leverageEnabled: true, hasLeverage: true, waitForRoutes: true })
    cy.get(ROUTE_ERROR).should('not.exist')
  })

  it('warns and blocks create loan calldata above the size limit', () => {
    const scenario = setupMockedScenario('create-loan', {
      chainId: CHAIN_ID,
      approved: true,
      leverage: true,
      routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
    })
    const { borrow, collateral } = scenario
    cy.mount(<LlamalendFormTest scenario={scenario} form="create-loan" />)

    writeCreateLoanForm(scenario, { collateral, borrow, leverageEnabled: true, hasLeverage: true })
    checkOversizedCalldataBlocked('create-loan-submit-button')
  })

  it('warns and blocks borrow more calldata above the size limit', () => {
    const scenario = setupMockedScenario('borrow-more', {
      chainId: CHAIN_ID,
      approved: true,
      leverage: true,
      leverageImplementation: 'zapV2',
      routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
    })
    cy.mount(<LlamalendFormTest scenario={scenario} form="borrow-more" />)

    writeBorrowMoreForm(scenario, { debt: scenario.borrow, hasBorrowMoreLeverage: true, leverageEnabled: true })
    checkOversizedCalldataBlocked('borrow-more-submit-button')
  })

  it('warns and blocks repay calldata above the size limit', () => {
    const scenario = setupMockedScenario('repay', {
      chainId: CHAIN_ID,
      approved: true,
      leverage: true,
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
    checkOversizedCalldataBlocked('repay-submit-button')
  })
})
