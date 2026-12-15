import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { Decimal } from '@primitives/decimal.utils'
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>

/** Checks the llamalend.js calls of the unstake form */
export const unstakeAssert = ({
  amount,
  unstakeShares,
  useMax,
  sharedStubs,
  stubs: { unstake, ...stubs },
}: {
  amount: Decimal
  unstakeShares: Decimal
  useMax: boolean
  sharedStubs: Stubs
  stubs: Stubs & { unstake: { callCount: number } }
}): ScenarioAssert & { blocked: () => void } => ({
  beforeSubmit: () => {
    expect(sharedStubs.walletBalances).to.have.been.calledWithExactly(TEST_ADDRESS)
    expect(sharedStubs.statsRates).to.have.been.calledWithExactly(false, false)
    if (!useMax) expect(stubs.convertToShares).to.have.been.calledWithExactly(amount)
    expect(stubs.estimateGasUnstake).to.have.been.calledWithExactly(unstakeShares)
    expect(unstake.callCount).to.equal(0)
  },
  afterSubmit: () => expect(unstake).to.have.been.calledOnceWithExactly(unstakeShares),
  blocked: () => expect(unstake.callCount).to.equal(0),
})
