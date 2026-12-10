/* eslint-disable @typescript-eslint/no-unused-expressions */
import type { Decimal } from '@primitives/decimal.utils'
import type { ScenarioAssert } from '../../types'

/** Checks the llamalend.js calls of the add collateral form, the same on every market kind */
export const addCollateralAssert = ({
  approved,
  stubs,
  collateral,
}: {
  approved: boolean
  stubs: Record<string, unknown>
  collateral: Decimal
}): ScenarioAssert => ({
  beforeSubmit: () => {
    expect(stubs.addCollateralIsApproved).to.have.been.calledWithExactly(collateral)
    expect(stubs.addCollateralHealth).to.have.been.calledWithExactly(collateral, false)
    expect(stubs.addCollateralPrices).to.have.been.calledWithExactly(collateral)
    if (approved) {
      expect(stubs.estimateGasAddCollateral).to.have.been.calledWithExactly(collateral)
      expect(stubs.estimateGasAddCollateralApprove).to.not.have.been.called
    } else {
      expect(stubs.estimateGasAddCollateralApprove).to.have.been.calledWithExactly(collateral)
    }
    expect(stubs.addCollateral).to.not.have.been.called
  },
  afterSubmit: () => {
    expect(stubs.addCollateral).to.have.been.calledOnceWithExactly(collateral)
    if (approved) {
      expect(stubs.addCollateralApprove).to.not.have.been.called
    } else {
      expect(stubs.addCollateralApprove).to.have.been.calledOnceWithExactly(collateral)
    }
  },
})
