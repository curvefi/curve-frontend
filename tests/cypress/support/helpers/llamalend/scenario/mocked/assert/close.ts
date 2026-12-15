/* eslint-disable @typescript-eslint/no-unused-expressions */
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>

/** Checks the llamalend.js calls of the close position form */
export const closeAssert = ({
  approved,
  stubs,
  expected,
}: {
  approved: boolean
  stubs: Stubs
  expected: Record<string, readonly unknown[]>
}): ScenarioAssert => ({
  beforeSubmit: () => {
    expect(stubs.selfLiquidateIsApproved).to.have.been.calledWithExactly(...expected.isApproved)
  },
  afterSubmit: () => {
    if (approved) {
      expect(stubs.estimateGasSelfLiquidateApprove).to.not.have.been.called
      expect(stubs.selfLiquidateApprove).to.not.have.been.called
    } else {
      expect(stubs.estimateGasSelfLiquidate).to.have.been.calledWithExactly(...expected.estimateGas)
      expect(stubs.selfLiquidateApprove).to.have.been.calledWithExactly(...expected.approve)
    }
    expect(stubs.selfLiquidate).to.have.been.calledWithExactly(...expected.submit)
  },
})
