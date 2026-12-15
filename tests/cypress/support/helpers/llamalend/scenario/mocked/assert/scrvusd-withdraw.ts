/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { Decimal } from '@primitives/decimal.utils'
import type { ScenarioAssert } from '../../types'

type Stubs = Record<string, unknown>

/** Checks the llamalend.js calls of the scrvUSD withdraw form */
export const scrvUsdWithdrawAssert = ({
  amount,
  exchangeRateAmount,
  stubs,
}: {
  amount: Decimal
  exchangeRateAmount: number
  stubs: Stubs
}): ScenarioAssert => ({
  beforeSubmit: () => {
    expect(stubs.userBalances).to.have.been.calledWithExactly(TEST_ADDRESS)
    expect(stubs.convertToShares).to.have.been.calledWithExactly(exchangeRateAmount)
    expect(stubs.previewRedeem).to.have.been.calledWithExactly(amount)
    expect(stubs.estimateGasRedeem).to.have.been.calledWithExactly(amount)
    expect(stubs.redeem).to.not.have.been.called
  },
  afterSubmit: () => {
    expect(stubs.redeem).to.have.been.calledOnceWithExactly(amount)
  },
})
