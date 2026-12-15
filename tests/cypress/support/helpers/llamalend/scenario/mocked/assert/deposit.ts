/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { Decimal } from '@primitives/decimal.utils'
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>

/** Checks the llamalend.js calls of the deposit form */
export const depositAssert = ({
  amount,
  approved,
  sharedStubs,
  stubs,
}: {
  amount: Decimal
  approved: boolean
  sharedStubs: Stubs
  stubs: Stubs
}): ScenarioAssert & { blocked: () => void } => ({
  beforeSubmit: () => {
    expect(sharedStubs.walletBalances).to.have.been.calledWithExactly(TEST_ADDRESS)
    expect(sharedStubs.statsRates).to.have.been.calledWithExactly(false, false)
    expect(sharedStubs.statsFutureRates).to.have.been.calledWithExactly(amount, '0', false)
    expect(stubs.maxDeposit).to.have.been.calledWithExactly()
    expect(stubs.previewDeposit).to.have.been.calledWithExactly(amount)
    expect(stubs.depositIsApproved).to.have.been.calledWithExactly(amount)
    if (approved) {
      expect(stubs.estimateGasDeposit).to.have.been.calledWithExactly(amount)
      expect(stubs.estimateGasDepositApprove).to.not.have.been.called
    } else {
      expect(stubs.estimateGasDepositApprove).to.have.been.calledWithExactly(amount)
    }
    expect(stubs.depositApprove).to.not.have.been.called
    expect(stubs.deposit).to.not.have.been.called
  },
  afterSubmit: () => {
    expect(stubs.estimateGasDeposit).to.have.been.calledWithExactly(amount)
    expect(stubs.deposit).to.have.been.calledOnceWithExactly(amount)
    if (approved) expect(stubs.depositApprove).to.not.have.been.called
    else expect(stubs.depositApprove).to.have.been.calledOnceWithExactly(amount)
  },
  blocked: () => {
    expect(stubs.depositApprove).to.not.have.been.called
    expect(stubs.deposit).to.not.have.been.called
  },
})
