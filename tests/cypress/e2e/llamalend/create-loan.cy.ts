import { mockMerklCampaigns } from '@cy/support/helpers/lending-mocks'
import { getActionValue } from '@cy/support/helpers/llamalend/action-info.helpers'
import {
  checkLoanDetailsLoaded,
  checkLoanRangeSlider,
  getLeverageMode,
  writeCreateLoanForm,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { getMarketVersion, isCreateLoanLeverageAvailable } from '@cy/support/helpers/llamalend/kinds'
import {
  getMarketTitle,
  getMarketPath,
  getRunLoanKinds,
  oneLoanTestMarket,
} from '@cy/support/helpers/llamalend/markets.utils'
import { E2E_SCENARIO } from '@cy/support/helpers/llamalend/scenario/types'
import { MarketVersion } from '@evm-ui/types/market'

const testCases = getRunLoanKinds().map(oneLoanTestMarket)

describe('Create loan', () => {
  beforeEach(() => mockMerklCampaigns())

  testCases.forEach(market => {
    const {
      loanAmounts: { collateral, borrow },
    } = market
    // never ticks leverage, as the "max_borrowable" query always fails for the 'fake' e2e account: the market only decides whether the checkbox shows
    const leverageMode = getLeverageMode(isCreateLoanLeverageAvailable(market))
    const expectError = 'maximum collateral amount'

    it(getMarketTitle(market), () => {
      cy.visit(getMarketPath(market))
      getActionValue('market-id', 'llamalend.marketMetadata').should('equal', market.id)
      if (getMarketVersion(market) === MarketVersion.v2) {
        getActionValue('market-borrow-cap', 'llamalend.liquidity')
          .should('exist')
          .then(Number)
          .should('be.at.least', +borrow)
      } else {
        cy.get('[data-testid="market-borrow-cap"]').should('not.exist')
      }
      getActionValue('market-available-liquidity', 'llamalend.liquidity')
        .should('exist')
        .then(Number)
        .should('be.at.least', +borrow)
      writeCreateLoanForm(E2E_SCENARIO, { collateral, borrow, leverageMode })
      checkLoanDetailsLoaded(E2E_SCENARIO, { leverageMode, expectError })
      checkLoanRangeSlider(E2E_SCENARIO)
      checkLoanDetailsLoaded(E2E_SCENARIO, { leverageMode, expectError })
      // e2e tests run with a 'fake' account so the transaction fails
      cy.get(`[data-testid="create-loan-submit-button"]`).should('be.disabled')
    })
  })
})
