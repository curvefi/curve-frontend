import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { ScenarioAssert } from '../../types'

/** Checks the llamalend.js calls of the borrow claim form */
export const borrowClaimAssert = ({
  shouldClaimCrv,
  collateralRewards,
}: {
  shouldClaimCrv: boolean
  collateralRewards: Pick<LendMarketTemplate['collateralRewards'], 'claimableCrv' | 'estimateGas' | 'claimCrv'>
}): ScenarioAssert => ({
  beforeSubmit: () => {
    expect(collateralRewards.claimableCrv).to.have.been.calledWithExactly(TEST_ADDRESS)
    if (shouldClaimCrv) {
      expect(collateralRewards.estimateGas.claimCrv).to.have.been.calledWithExactly()
    }
  },
  afterSubmit: () => {
    expect(collateralRewards.claimCrv).to.have.been.calledWithExactly()
  },
})
