import { isLeverageAllowed } from '@/llamalend/llama.utils'
import { mockMerklCampaigns } from '@cy/support/helpers/lending-mocks'
import {
  checkLoanDetailsLoaded,
  checkLoanRangeSlider,
  getLeverageToggle,
  writeCreateLoanForm,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { getMarketTitle, getMarketPath, oneLoanTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { E2E_SCENARIO } from '@cy/support/helpers/llamalend/scenario/types'
import { MarketType } from '@evm-ui/types/market'
import { recordValues } from '@primitives/objects.utils'

const testCases = recordValues(MarketType).map(oneLoanTestMarket)

describe('Create loan', () => {
  beforeEach(() => mockMerklCampaigns())

  testCases.forEach(market => {
    const {
      chainId,
      controller,
      loanAmounts: { collateral, borrow },
    } = market
    // never ticks leverage, as the "max_borrowable" query always fails for the 'fake' e2e account: the market only decides whether the checkbox shows
    const leverage = getLeverageToggle(!!isLeverageAllowed(chainId, controller))
    const expectError = 'maximum collateral amount'

    it(getMarketTitle(market), () => {
      cy.visit(getMarketPath(market), { onBeforeLoad: win => (win.CypressTestConnectorChain = chainId) })
      writeCreateLoanForm(E2E_SCENARIO, { collateral, borrow, leverage })
      checkLoanDetailsLoaded(E2E_SCENARIO, { leverage, expectError })
      checkLoanRangeSlider(E2E_SCENARIO)
      checkLoanDetailsLoaded(E2E_SCENARIO, { leverage, expectError })
      // e2e tests run with a 'fake' account so the transaction fails
      cy.get(`[data-testid="create-loan-submit-button"]`).should('be.disabled')
    })
  })
})
