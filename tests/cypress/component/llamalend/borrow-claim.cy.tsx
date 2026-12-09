import {
  checkBorrowClaimDetailsLoaded,
  checkBorrowClaimTableState,
  submitBorrowClaim,
  validateBorrowClaimFormState,
} from '@cy/support/helpers/llamalend/forms/borrow-claim.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases = [
  { title: 'no rewards', claimableCrv: '0' },
  { title: 'CRV rewards present', claimableCrv: '5.00' },
] as const

describe('BorrowClaimForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ title, claimableCrv }) => {
    it(`shows ${title} state`, () => {
      const scenario = setupMockedScenario('borrow-claim', { chainId, claimableCrv })
      const { expected, assert } = scenario

      cy.mount(<LlamalendFormTest scenario={scenario} form="borrow-claim" />)

      checkBorrowClaimTableState(expected.table)
      validateBorrowClaimFormState({ crvButtonDisabled: expected.crvButtonDisabled })

      checkBorrowClaimDetailsLoaded({ hasCrvRewards: expected.shouldClaimCrv })
      cy.then(assert.beforeSubmit)

      if (!expected.shouldClaimCrv) return

      submitBorrowClaim().then(assert.afterSubmit)
    })
  })
})
