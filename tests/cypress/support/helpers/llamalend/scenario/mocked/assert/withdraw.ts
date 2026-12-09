/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { Decimal } from '@primitives/decimal.utils'
import { decimalMinus } from '@ui/lib/decimal'
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>

/** Checks the llamalend.js calls of the withdraw form, which redeems the shares when withdrawing everything */
export const withdrawAssert = ({
  amount,
  submitAmount,
  redeemAll,
  sharedStubs,
  stubs,
}: {
  amount: Decimal
  submitAmount: Decimal
  redeemAll: boolean
  sharedStubs: Stubs
  stubs: Stubs
}): ScenarioAssert & { blocked: () => void } => ({
  beforeSubmit: () => {
    expect(sharedStubs.walletBalances).to.have.been.calledWithExactly(TEST_ADDRESS)
    expect(sharedStubs.statsRates).to.have.been.calledWithExactly(false, false)
    expect(sharedStubs.statsFutureRates).to.have.been.calledWithExactly(decimalMinus('0', amount), '0', false)
    expect(stubs.maxWithdraw).to.have.been.calledWithExactly(TEST_ADDRESS)
    expect(stubs.maxRedeem).to.have.been.calledWithExactly(TEST_ADDRESS)
    if (redeemAll) expect(stubs.previewWithdraw).to.not.have.been.called
    else expect(stubs.previewWithdraw).to.have.been.calledWithExactly(amount)
    expect(redeemAll ? stubs.estimateGasRedeem : stubs.estimateGasWithdraw).to.have.been.calledWithExactly(submitAmount)
    expect(stubs.withdraw).to.not.have.been.called
    expect(stubs.redeem).to.not.have.been.called
  },
  afterSubmit: () => {
    expect(redeemAll ? stubs.redeem : stubs.withdraw).to.have.been.calledOnceWithExactly(submitAmount)
    expect(redeemAll ? stubs.withdraw : stubs.redeem).to.not.have.been.called
    if (!redeemAll) expect(stubs.estimateGasRedeem).to.not.have.been.called
  },
  blocked: () => {
    expect(stubs.withdraw).to.not.have.been.called
    expect(stubs.redeem).to.not.have.been.called
  },
})
