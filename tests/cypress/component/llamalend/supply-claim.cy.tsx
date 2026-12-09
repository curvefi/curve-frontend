import { oneAddress } from '@cy/support/generators'
import {
  checkClaimDetailsLoaded,
  checkClaimTableState,
  submitClaimAndSettle,
  validateClaimTabState,
} from '@cy/support/helpers/llamalend/forms/supply/claim.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { Decimal } from '@primitives/decimal.utils'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases: { title: string; claimableCrv: Decimal; claimableRewards: { amount: Decimal; symbol: string }[] }[] = [
  { title: 'no rewards', claimableCrv: '0', claimableRewards: [] },
  { title: 'crv only', claimableCrv: '5.00', claimableRewards: [] },
  { title: 'rewards only', claimableCrv: '0', claimableRewards: [{ amount: '2.50', symbol: 'CVX' }] },
  { title: 'crv and rewards', claimableCrv: '5.00', claimableRewards: [{ amount: '2.50', symbol: 'CVX' }] },
]

describe('SupplyClaimTab (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ title, claimableCrv, claimableRewards }) => {
    it(`shows ${title} state`, () => {
      const scenario = setupMockedScenario('supply-claim', {
        chainId,
        claimableCrv,
        claimableRewards: claimableRewards.map(reward => ({ ...reward, token: oneAddress() })),
      })
      const { expected, stubs, assert } = scenario

      cy.mount(<LlamalendFormTest scenario={scenario} form="supply-claim" />)

      checkClaimTableState({ rows: expected.table.rows, totalNotional: expected.table.totalNotional })

      validateClaimTabState(scenario, {
        crvButtonDisabled: expected.crvButtonDisabled,
        otherRewardsButtonDisabled: expected.otherRewardsButtonDisabled,
      })

      cy.wrap(stubs.claimableCrv).should('have.been.calledWithExactly', ...expected.claimableCrv)
      cy.then(assert.beforeSubmit)

      if (expected.crvButtonDisabled && expected.otherRewardsButtonDisabled) {
        checkClaimDetailsLoaded(scenario, { hasCrvRewards: false, hasOtherRewards: false })
        return
      }

      // Validate claim details are fully loaded
      checkClaimDetailsLoaded(scenario, {
        hasCrvRewards: expected.shouldClaimCrv,
        hasOtherRewards: expected.shouldClaimRewards,
        expectedSymbols: expected.table.rows.map(({ symbol }) => symbol),
      })

      if (expected.shouldClaimCrv) submitClaimAndSettle(scenario, 'crv')
      if (expected.shouldClaimRewards) submitClaimAndSettle(scenario, 'other')

      cy.then(assert.afterSubmit)
    })
  })
})
