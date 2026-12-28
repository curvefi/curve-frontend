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
  normalStubs,
  zapV2Stubs,
  normalExpected,
  zapV2Expected,
}: {
  leverageEnabled: boolean
  approved: boolean
  controllerApproved: boolean
  controllerApproval: ControllerApproval
  normalStubs: Stubs
  zapV2Stubs: Stubs
  normalExpected: Record<string, readonly unknown[]>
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
      expect(normalStubs.rates).to.have.been.called
      expect(normalStubs.borrowMoreHealth).to.have.been.calledWithExactly(...normalExpected.health, false)
      expect(normalStubs.borrowMoreMaxRecv).to.have.been.calledWithExactly(...normalExpected.maxRecv)
      expect(normalStubs.borrowMoreIsApproved).to.have.been.calledWithExactly(...normalExpected.isApproved)
      if (approved) {
        expect(normalStubs.estimateGasBorrowMore).to.have.been.calledWithExactly(...normalExpected.estimateGas)
        expect(normalStubs.estimateGasBorrowMoreApprove).to.not.have.been.called
      } else {
        expect(normalStubs.estimateGasBorrowMoreApprove).to.have.been.calledWithExactly(
          ...normalExpected.estimateGasApprove,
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
      expect(normalStubs.borrowMore).to.have.been.calledWithExactly(...normalExpected.submit)
      if (approved) {
        expect(normalStubs.estimateGasBorrowMore).to.have.been.calledWithExactly(...normalExpected.estimateGas)
        expect(normalStubs.borrowMoreApprove).to.not.have.been.called
      } else {
        expect(normalStubs.borrowMoreApprove).to.have.been.calledWithExactly(...normalExpected.approve)
      }
    }
  },
})
