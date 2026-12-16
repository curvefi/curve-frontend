/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { ScenarioAssert } from '../../types'
import type { createControllerApprovalStubs } from '../shared.mocks'

type Stubs = Record<string, unknown>
type ControllerApproval = ReturnType<typeof createControllerApprovalStubs>

/** Checks the llamalend.js calls of the borrow-more form */
export const borrowMoreAssert = ({
  leverageEnabled,
  approved,
  controllerApproved,
  controllerApproval,
  unleveragedStubs,
  zapV2Stubs,
  unleveragedExpected,
  zapV2Expected,
}: {
  leverageEnabled: boolean
  approved: boolean
  controllerApproved: boolean
  controllerApproval: ControllerApproval
  unleveragedStubs: Stubs
  zapV2Stubs: Stubs
  unleveragedExpected: Record<string, readonly unknown[]>
  zapV2Expected: Record<string, object>
}): ScenarioAssert => ({
  beforeSubmit: () => {
    if (leverageEnabled) {
      expect(controllerApproval.isControllerApproved).to.have.been.calledWithExactly(TEST_ADDRESS)
      expect(controllerApproval.setControllerApproval).to.not.have.been.called
      expect(zapV2Stubs.borrowMore).to.not.have.been.called
      expect(zapV2Stubs.maxLeverage).to.have.been.called
      expect(zapV2Stubs.borrowMoreExpectedMetrics).to.have.been.calledWithMatch(zapV2Expected.metrics)
      expect(zapV2Stubs.borrowMoreMaxRecv).to.have.been.calledWithMatch(zapV2Expected.maxRecv)
      expect(zapV2Stubs.borrowMoreIsApproved).to.have.been.calledWithMatch(zapV2Expected.isApproved)
      expect(zapV2Stubs.borrowMoreExpectedCollateral).to.have.been.calledWithMatch(zapV2Expected.expectedCollateral)
      expect(zapV2Stubs.borrowMoreFutureLeverage).to.not.have.been.called
      if (!controllerApproved) {
        expect(zapV2Stubs.estimateGasBorrowMore).to.not.have.been.called
        expect(zapV2Stubs.estimateGasBorrowMoreApprove).to.not.have.been.called
      } else if (approved) {
        expect(zapV2Stubs.estimateGasBorrowMore).to.have.been.calledWithMatch(zapV2Expected.estimateGas)
        expect(zapV2Stubs.estimateGasBorrowMoreApprove).to.not.have.been.called
      } else {
        expect(zapV2Stubs.estimateGasBorrowMoreApprove).to.have.been.calledWithMatch(zapV2Expected.estimateGasApprove)
      }
    } else {
      expect(unleveragedStubs.rates).to.have.been.called
      expect(unleveragedStubs.borrowMoreHealth).to.have.been.calledWithExactly(...unleveragedExpected.health, false)
      expect(unleveragedStubs.borrowMoreMaxRecv).to.have.been.calledWithExactly(...unleveragedExpected.maxRecv)
      expect(unleveragedStubs.borrowMoreIsApproved).to.have.been.calledWithExactly(...unleveragedExpected.isApproved)
      if (approved) {
        expect(unleveragedStubs.estimateGasBorrowMore).to.have.been.calledWithExactly(
          ...unleveragedExpected.estimateGas,
        )
        expect(unleveragedStubs.estimateGasBorrowMoreApprove).to.not.have.been.called
      } else {
        expect(unleveragedStubs.estimateGasBorrowMoreApprove).to.have.been.calledWithExactly(
          ...unleveragedExpected.estimateGasApprove,
        )
      }
    }
  },
  afterSubmit: () => {
    if (leverageEnabled) {
      expect(controllerApproval.setControllerApproval.callCount).to.equal(controllerApproved ? 0 : 1)
      expect(zapV2Stubs.borrowMore).to.have.been.calledOnce
      expect(zapV2Stubs.borrowMore).to.have.been.calledWithMatch(zapV2Expected.submit)
      if (approved) {
        expect(zapV2Stubs.estimateGasBorrowMore).to.have.been.calledWithMatch(zapV2Expected.estimateGas)
        expect(zapV2Stubs.borrowMoreApprove).to.not.have.been.called
      } else {
        expect(zapV2Stubs.borrowMoreApprove).to.have.been.calledWithMatch(zapV2Expected.approve)
      }
    } else {
      expect(unleveragedStubs.borrowMore).to.have.been.calledWithExactly(...unleveragedExpected.submit)
      if (approved) {
        expect(unleveragedStubs.estimateGasBorrowMore).to.have.been.calledWithExactly(
          ...unleveragedExpected.estimateGas,
        )
        expect(unleveragedStubs.borrowMoreApprove).to.not.have.been.called
      } else {
        expect(unleveragedStubs.borrowMoreApprove).to.have.been.calledWithExactly(...unleveragedExpected.approve)
      }
    }
  },
})
