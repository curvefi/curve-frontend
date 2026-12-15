/* eslint-disable @typescript-eslint/no-unused-expressions */
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>
type Expected = Record<
  | 'isAvailable'
  | 'rates'
  | 'futureRates'
  | 'tokensToShrink'
  | 'health'
  | 'prices'
  | 'isApproved'
  | 'estimateGas'
  | 'approve'
  | 'submit',
  readonly unknown[]
>

/** Checks the llamalend.js calls of the reset position form */
export const resetAssert = ({
  approved,
  stubs,
  expected,
}: {
  approved: boolean
  stubs: Stubs
  expected: Expected
}): ScenarioAssert => ({
  beforeSubmit: () => {
    cy.wrap(stubs.repayHealth).should('have.been.calledWithExactly', ...expected.health)
    cy.then(() => {
      expect(stubs.isRepayWithShrinkAvailable).to.have.been.calledWithExactly(...expected.isAvailable)
      expect(stubs.rates).to.have.been.calledWithExactly(...expected.rates)
      expect(stubs.futureRates).to.have.been.calledWithExactly(...expected.futureRates)
      expect(stubs.tokensToShrink).to.have.been.calledWithExactly(...expected.tokensToShrink)
      expect(stubs.repayHealth).to.have.been.calledWithExactly(...expected.health)
      expect(stubs.repayPrices).to.have.been.calledWithExactly(...expected.prices)
      expect(stubs.repayIsApproved).to.have.been.calledWithExactly(...expected.isApproved)
    })
  },
  afterSubmit: () => {
    expect(stubs.estimateGasRepay).to.have.been.calledWithExactly(...expected.estimateGas)
    if (approved) {
      expect(stubs.estimateGasRepayApprove).to.not.have.been.called
      expect(stubs.repayApprove).to.not.have.been.called
    } else {
      expect(stubs.estimateGasRepayApprove).to.have.been.calledWithExactly(...expected.approve)
      expect(stubs.repayApprove).to.have.been.calledWithExactly(...expected.approve)
    }
    expect(stubs.repay).to.have.been.calledWithExactly(...expected.submit)
  },
})
