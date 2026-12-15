/* eslint-disable @typescript-eslint/no-unused-expressions */
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>

/** Checks the llamalend.js calls of the improve health form */
export const improveHealthAssert = ({
  approved,
  stubs,
  expected,
}: {
  approved: boolean
  stubs: Stubs
  expected: Record<string, readonly unknown[]>
}): ScenarioAssert => ({
  beforeSubmit: () => {
    cy.wrap(stubs.repayHealth).should('have.been.calledWithExactly', ...expected.health)
    cy.then(() => {
      expect(stubs.parameters).to.have.been.calledWithExactly()
      expect(stubs.repayHealth).to.have.been.calledWithExactly(...expected.health)
      expect(stubs.repayPrices).to.have.been.calledWithExactly(...expected.prices)
      expect(stubs.repayIsApproved).to.have.been.calledWithExactly(...expected.isApproved)
      if (approved) {
        expect(stubs.estimateGasRepayApprove).to.not.have.been.called
        expect(stubs.estimateGasRepay).to.have.been.calledWithExactly(...expected.estimateGas)
      } else {
        expect(stubs.estimateGasRepayApprove).to.have.been.calledWithExactly(...expected.estimateGasApprove)
      }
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
