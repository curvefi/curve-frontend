import { getTokens } from '@/llamalend/llama.utils'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import {
  DEFAULT_CONTROLLER_APPROVAL_TEST_CASE,
  TEST_ADDRESS,
  ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
} from '@cy/support/helpers/llamalend/mock-loan-test-data'
import { seedCrvUsdBalance } from '@cy/support/helpers/llamalend/query-cache.helpers'
import {
  checkRepayDetailsLoaded,
  selectRepayToken,
  submitRepayForm,
  writeRepayLoanForm,
} from '@cy/support/helpers/llamalend/repay-loan.helpers'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { MarketVersion } from '@evm-ui/types/market'
import { CRVUSD_ADDRESS } from '@evm-ui/utils'

const CHAIN_ID = 1

const testCases = [
  ...[
    { ...DEFAULT_CONTROLLER_APPROVAL_TEST_CASE, approved: true, title: 'fills and submits (already approved)' },
    { ...DEFAULT_CONTROLLER_APPROVAL_TEST_CASE, approved: false, title: 'fills, approves, and submits' },
  ].map(testCase => ({ ...testCase, leverage: false, repayToken: 'borrowed' as const })),
  {
    ...DEFAULT_CONTROLLER_APPROVAL_TEST_CASE,
    approved: true, // repaying from the position collateral needs no token approval
    title: 'fills and submits with leverage',
    leverage: true,
    repayToken: 'collateral' as const,
  },
  {
    title: 'approves delegation and repays on LLv2 with oversized calldata',
    approved: true,
    leverage: true,
    repayToken: 'collateral',
    controllerApproved: false,
    marketVersion: MarketVersion.v2,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
  },
]

describe('RepayForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(
    ({ approved, leverage, repayToken, title, controllerApproved = true, marketVersion, routeCalldata }) => {
      it(title, () => {
        const scenario = setupMockedScenario('repay', {
          chainId: CHAIN_ID,
          approved,
          leverage,
          controllerApproved,
          marketVersion,
          routeCalldata,
        })
        const { borrow, collateral, currentDebt, futureDebt, market, assert } = scenario
        const amount = repayToken === 'collateral' ? collateral : borrow
        const { collateralToken } = getTokens(market)
        const token =
          repayToken === 'collateral'
            ? { symbol: collateralToken.symbol, tokenAddress: collateralToken.address }
            : { symbol: 'crvUSD', tokenAddress: CRVUSD_ADDRESS }

        seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: borrow })

        cy.mount(<LlamalendFormTest scenario={scenario} form="repay" />)

        selectRepayToken({ ...token, hasRepayTokenDropdown: leverage })
        writeRepayLoanForm(scenario, { amount, waitForRoutes: leverage })
        checkRepayDetailsLoaded(scenario, {
          debt: { current: currentDebt, future: futureDebt, symbol: 'crvUSD' },
          leverageEnabled: leverage,
          controllerApproved,
        })

        cy.then(assert.beforeSubmit)
        submitRepayForm(scenario, { controllerApproved }).then(assert.afterSubmit)
      })
    },
  )
})
