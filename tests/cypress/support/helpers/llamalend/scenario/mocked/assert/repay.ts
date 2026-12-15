/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { ScenarioAssert } from '../../types'
import type { createControllerApprovalStubs } from '../shared.mocks'

type Stubs = Record<string, unknown>
type ControllerApproval = ReturnType<typeof createControllerApprovalStubs>

/** Checks the llamalend.js calls of the repay form */
export const repayAssert = ({
  leverage,
  approved,
  controllerApproved,
  controllerApproval,
  normalStubs,
  leverageStubs,
  normalExpected,
  leverageExpected,
}: {
  leverage: boolean
  approved: boolean
  controllerApproved: boolean
  controllerApproval: ControllerApproval
  normalStubs: Stubs
  leverageStubs: Stubs
  normalExpected: Record<string, readonly unknown[]>
  leverageExpected: Record<string, object>
}): ScenarioAssert => ({
  beforeSubmit: leverage
    ? () => {
        expect(controllerApproval.isControllerApproved).to.have.been.calledWithExactly(TEST_ADDRESS)
        expect(controllerApproval.setControllerApproval).to.not.have.been.called
        expect(leverageStubs.repay).to.not.have.been.called
        expect(leverageStubs.repayExpectedMetrics).to.have.been.calledWithMatch(leverageExpected.metrics)
        expect(leverageStubs.repayIsApproved).to.not.have.been.called
        expect(leverageStubs.estimateGasRepayApprove).to.not.have.been.called
        expect(leverageStubs.repayExpectedBorrowed).to.have.been.calledWithMatch(leverageExpected.expectedBorrowed)
        expect(leverageStubs.repayFutureLeverage).to.not.have.been.called
        if (controllerApproved) {
          expect(leverageStubs.estimateGasRepay).to.have.been.calledWithMatch(leverageExpected.estimateGas)
        } else {
          expect(leverageStubs.estimateGasRepay).to.not.have.been.called
        }
      }
    : () => {
        expect(normalStubs.parameters).to.have.been.calledWithExactly()
        expect(normalStubs.repayHealth).to.have.been.calledWithExactly(...normalExpected.health)
        expect(normalStubs.repayPrices).to.have.been.calledWithExactly(...normalExpected.prices)
        expect(normalStubs.repayIsApproved).to.have.been.calledWithExactly(...normalExpected.isApproved)
        if (approved) {
          expect(normalStubs.estimateGasRepay).to.have.been.calledWithExactly(...normalExpected.estimateGas)
          expect(normalStubs.estimateGasRepayApprove).to.not.have.been.called
        } else {
          expect(normalStubs.estimateGasRepayApprove).to.have.been.calledWithExactly(
            ...normalExpected.estimateGasApprove,
          )
        }
      },
  afterSubmit: leverage
    ? () => {
        expect(controllerApproval.setControllerApproval.callCount).to.equal(controllerApproved ? 0 : 1)
        expect(leverageStubs.repay).to.have.been.calledOnce
        expect(leverageStubs.estimateGasRepay).to.have.been.calledWithMatch(leverageExpected.estimateGas)
        expect(leverageStubs.repay).to.have.been.calledWithMatch(leverageExpected.submit)
        expect(leverageStubs.repayApprove).to.not.have.been.called
      }
    : () => {
        expect(normalStubs.estimateGasRepay).to.have.been.calledWithExactly(...normalExpected.estimateGas)
        expect(normalStubs.repay).to.have.been.calledWithExactly(...normalExpected.submit)
        if (approved) {
          expect(normalStubs.repayApprove).to.not.have.been.called
        } else {
          expect(normalStubs.repayApprove).to.have.been.calledWithExactly(...normalExpected.approve)
        }
      },
})
