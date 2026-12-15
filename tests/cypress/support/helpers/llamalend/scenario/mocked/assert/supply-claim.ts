/* eslint-disable @typescript-eslint/no-unused-expressions */
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>

/** Checks the llamalend.js calls of the supply claim tab, each reward type is only estimated and claimed when claimable */
export const supplyClaimAssert = ({
  expected,
  stubs,
}: {
  expected: {
    claimableCrv: readonly unknown[]
    claimableRewards: readonly unknown[]
    shouldClaimCrv: boolean
    shouldClaimRewards: boolean
  }
  stubs: Stubs
}): ScenarioAssert => ({
  beforeSubmit: () => {
    expect(stubs.claimableCrv).to.have.been.calledWithExactly(...expected.claimableCrv)
    expect(stubs.claimableRewards).to.have.been.calledWithExactly(...expected.claimableRewards)
    if (expected.shouldClaimCrv) {
      expect(stubs.estimateGasClaimCrv).to.have.been.calledWithExactly()
    } else {
      expect(stubs.estimateGasClaimCrv).to.not.have.been.called
    }
    if (expected.shouldClaimRewards) {
      expect(stubs.estimateGasClaimRewards).to.have.been.calledWithExactly()
    } else {
      expect(stubs.estimateGasClaimRewards).to.not.have.been.called
    }
  },
  afterSubmit: () => {
    if (expected.shouldClaimCrv) {
      expect(stubs.claimCrv).to.have.been.calledWithExactly()
    } else {
      expect(stubs.claimCrv).to.not.have.been.called
    }
    if (expected.shouldClaimRewards) {
      expect(stubs.claimRewards).to.have.been.calledWithExactly()
    } else {
      expect(stubs.claimRewards).to.not.have.been.called
    }
  },
})
