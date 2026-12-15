/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { Decimal } from '@primitives/decimal.utils'
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>

/** Checks the llamalend.js calls of the scrvUSD deposit form */
export const scrvUsdDepositAssert = ({
  amount,
  approved,
  approveInfinite,
  exchangeRateAmount,
  stubs,
}: {
  amount: Decimal
  approved: boolean
  approveInfinite: boolean
  exchangeRateAmount: number
  stubs: Stubs
}): ScenarioAssert => ({
  beforeSubmit: () => {
    expect(stubs.userBalances).to.have.been.calledWithExactly(TEST_ADDRESS)
    expect(stubs.convertToShares).to.have.been.calledWithExactly(exchangeRateAmount)
    expect(stubs.previewDeposit).to.have.been.calledWithExactly(amount)
    expect(stubs.depositIsApproved).to.have.been.calledWithExactly(amount)
    expect(stubs.deposit).to.not.have.been.called
    expect(stubs.depositApprove).to.not.have.been.called
    if (approved) {
      expect(stubs.estimateGasDeposit).to.have.been.calledWithExactly(amount)
      expect(stubs.estimateGasDepositApprove).to.not.have.been.called
    } else {
      expect(stubs.estimateGasDepositApprove).to.have.been.calledWithExactly(amount)
      expect(stubs.estimateGasDeposit).to.not.have.been.called
    }
  },
  afterSubmit: () => {
    expect(stubs.deposit).to.have.been.calledOnceWithExactly(amount)
    if (approved) expect(stubs.depositApprove).to.not.have.been.called
    else expect(stubs.depositApprove).to.have.been.calledOnceWithExactly(amount, approveInfinite)
  },
})
