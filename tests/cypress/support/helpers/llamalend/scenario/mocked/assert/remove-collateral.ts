/* eslint-disable @typescript-eslint/no-unused-expressions */
import type { Decimal } from '@primitives/decimal.utils'
import type { ScenarioAssert } from '../../types'

/** Checks the llamalend.js calls of the remove collateral form, the same on every market kind */
export const removeCollateralAssert = ({
  stubs,
  collateral,
}: {
  stubs: Record<string, unknown>
  collateral: Decimal
}): ScenarioAssert => ({
  beforeSubmit: () => {
    expect(stubs.maxRemovable).to.have.been.calledWithExactly()
    expect(stubs.removeCollateralHealth).to.have.been.calledWithExactly(collateral, false)
    expect(stubs.removeCollateralPrices).to.have.been.calledWithExactly(collateral)
    expect(stubs.estimateGasRemoveCollateral).to.have.been.calledWithExactly(collateral)
    expect(stubs.removeCollateral).to.not.have.been.called
  },
  afterSubmit: () => {
    expect(stubs.removeCollateral).to.have.been.calledOnceWithExactly(collateral)
  },
})
