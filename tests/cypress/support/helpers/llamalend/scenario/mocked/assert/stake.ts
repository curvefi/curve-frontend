/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { Decimal } from '@primitives/decimal.utils'
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>

/** Checks the llamalend.js calls of the stake form */
export const stakeAssert = ({
  amount,
  stakeShares,
  approved,
  useMax,
  sharedStubs,
  stubs,
}: {
  amount: Decimal
  stakeShares: Decimal
  approved: boolean
  useMax: boolean
  sharedStubs: Stubs
  stubs: Stubs
}): ScenarioAssert & { blocked: () => void } => ({
  beforeSubmit: () => {
    expect(sharedStubs.walletBalances).to.have.been.calledWithExactly(TEST_ADDRESS)
    expect(sharedStubs.statsRates).to.have.been.calledWithExactly(false, false)
    if (!useMax) expect(stubs.convertToShares).to.have.been.calledWithExactly(amount)
    expect(stubs.stakeIsApproved).to.have.been.calledWithExactly(stakeShares)
    if (approved) {
      expect(stubs.estimateGasStake).to.have.been.calledWithExactly(stakeShares)
      expect(stubs.estimateGasStakeApprove).to.not.have.been.called
    } else {
      expect(stubs.estimateGasStakeApprove).to.have.been.calledWithExactly(stakeShares)
    }
    expect(stubs.stakeApprove).to.not.have.been.called
    expect(stubs.stake).to.not.have.been.called
  },
  afterSubmit: () => {
    expect(stubs.estimateGasStake).to.have.been.calledWithExactly(stakeShares)
    expect(stubs.stake).to.have.been.calledOnceWithExactly(stakeShares)
    if (approved) expect(stubs.stakeApprove).to.not.have.been.called
    else expect(stubs.stakeApprove).to.have.been.calledOnceWithExactly(stakeShares)
  },
  blocked: () => {
    expect(stubs.stakeApprove).to.not.have.been.called
    expect(stubs.stake).to.not.have.been.called
  },
})
