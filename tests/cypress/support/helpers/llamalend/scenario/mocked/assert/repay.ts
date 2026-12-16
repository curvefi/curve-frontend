/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { ScenarioAssert } from '../../types'
import type { RepayImplementation } from '../repay.mocks'
import type { createControllerApprovalStubs } from '../shared.mocks'

type Stubs = Record<string, unknown>
type ControllerApproval = ReturnType<typeof createControllerApprovalStubs>

/** Checks the llamalend.js calls of the repay form */
export const repayAssert = ({
  implementation,
  full,
  approved,
  controllerApproved,
  controllerApproval,
  unleveragedStubs,
  deleverageStubs,
  zapV2Stubs,
  unleveragedExpected,
  deleverageExpected,
  zapV2Expected,
}: {
  implementation: RepayImplementation
  full: boolean
  approved: boolean
  controllerApproved: boolean
  controllerApproval: ControllerApproval
  unleveragedStubs: Stubs
  deleverageStubs: Stubs
  zapV2Stubs: Stubs
  unleveragedExpected: Record<string, readonly unknown[]>
  deleverageExpected: Record<string, readonly unknown[]>
  zapV2Expected: Record<string, object>
}): ScenarioAssert => {
  const checkNoControllerApproval = () => {
    expect(controllerApproval.isControllerApproved).to.not.have.been.called
    expect(controllerApproval.setControllerApproval).to.not.have.been.called
  }
  const unleveraged: ScenarioAssert = full
    ? {
        beforeSubmit: () => {
          checkNoControllerApproval()
          expect(unleveragedStubs.repayIsApproved).to.not.have.been.called
          expect(unleveragedStubs.fullRepayIsApproved).to.have.been.calledWithExactly(TEST_ADDRESS)
          if (approved) {
            expect(unleveragedStubs.estimateGasFullRepay).to.have.been.calledWithExactly(TEST_ADDRESS)
            expect(unleveragedStubs.estimateGasFullRepayApprove).to.not.have.been.called
          } else {
            expect(unleveragedStubs.estimateGasFullRepayApprove).to.have.been.calledWithExactly(TEST_ADDRESS)
          }
          expect(unleveragedStubs.fullRepay).to.not.have.been.called
        },
        afterSubmit: () => {
          expect(unleveragedStubs.fullRepay).to.have.been.calledOnceWithExactly()
          expect(unleveragedStubs.repay).to.not.have.been.called
          expect(unleveragedStubs.repayApprove).to.not.have.been.called
          if (approved) {
            expect(unleveragedStubs.fullRepayApprove).to.not.have.been.called
          } else {
            expect(unleveragedStubs.fullRepayApprove).to.have.been.calledOnceWithExactly()
          }
        },
      }
    : {
        beforeSubmit: () => {
          checkNoControllerApproval()
          expect(unleveragedStubs.rates).to.have.been.called
          expect(unleveragedStubs.repayHealth).to.have.been.calledWithExactly(...unleveragedExpected.health)
          expect(unleveragedStubs.repayPrices).to.have.been.calledWithExactly(...unleveragedExpected.prices)
          expect(unleveragedStubs.repayIsApproved).to.have.been.calledWithExactly(...unleveragedExpected.isApproved)
          if (approved) {
            expect(unleveragedStubs.estimateGasRepay).to.have.been.calledWithExactly(...unleveragedExpected.estimateGas)
            expect(unleveragedStubs.estimateGasRepayApprove).to.not.have.been.called
          } else {
            expect(unleveragedStubs.estimateGasRepayApprove).to.have.been.calledWithExactly(
              ...unleveragedExpected.estimateGasApprove,
            )
          }
        },
        afterSubmit: () => {
          expect(unleveragedStubs.estimateGasRepay).to.have.been.calledWithExactly(...unleveragedExpected.estimateGas)
          expect(unleveragedStubs.repay).to.have.been.calledOnceWithExactly(...unleveragedExpected.submit)
          expect(unleveragedStubs.fullRepay).to.not.have.been.called
          if (approved) {
            expect(unleveragedStubs.repayApprove).to.not.have.been.called
          } else {
            expect(unleveragedStubs.repayApprove).to.have.been.calledWithExactly(...unleveragedExpected.approve)
          }
        },
      }
  const deleverage: ScenarioAssert = {
    beforeSubmit: () => {
      checkNoControllerApproval()
      expect(deleverageStubs.repayStablecoins).to.have.been.calledWithExactly(...deleverageExpected.stablecoins)
      expect(deleverageStubs.isAvailable).to.have.been.calledWithExactly(...deleverageExpected.withAddress)
      expect(deleverageStubs.isFullRepayment).to.have.been.calledWithExactly(...deleverageExpected.withAddress)
      expect(deleverageStubs.repayHealth).to.have.been.calledWithExactly(...deleverageExpected.health)
      if (full) {
        expect(deleverageStubs.repayPrices).to.not.have.been.called
      } else {
        expect(deleverageStubs.repayPrices).to.have.been.calledWithExactly(...deleverageExpected.withAddress)
      }
      expect(deleverageStubs.priceImpact).to.have.been.calledWithExactly(...deleverageExpected.priceImpact)
      expect(deleverageStubs.estimateGasRepay).to.have.been.calledWithExactly(...deleverageExpected.submit)
      expect(deleverageStubs.repay).to.not.have.been.called
      expect(unleveragedStubs.repayIsApproved).to.not.have.been.called
    },
    afterSubmit: () => {
      expect(deleverageStubs.repay).to.have.been.calledOnceWithExactly(...deleverageExpected.submit)
      expect(unleveragedStubs.repay).to.not.have.been.called
      expect(unleveragedStubs.fullRepay).to.not.have.been.called
      expect(unleveragedStubs.repayApprove).to.not.have.been.called
    },
  }
  const zapV2: ScenarioAssert = {
    beforeSubmit: () => {
      expect(controllerApproval.isControllerApproved).to.have.been.calledWithExactly(TEST_ADDRESS)
      expect(controllerApproval.setControllerApproval).to.not.have.been.called
      expect(zapV2Stubs.repay).to.not.have.been.called
      expect(zapV2Stubs.repayExpectedMetrics).to.have.been.calledWithMatch(zapV2Expected.metrics)
      expect(zapV2Stubs.repayIsApproved).to.not.have.been.called
      expect(zapV2Stubs.estimateGasRepayApprove).to.not.have.been.called
      expect(zapV2Stubs.repayExpectedBorrowed).to.have.been.calledWithMatch(zapV2Expected.expectedBorrowed)
      expect(zapV2Stubs.repayIsFull).to.have.been.calledWithMatch(zapV2Expected.expectedBorrowed)
      expect(zapV2Stubs.repayFutureLeverage).to.not.have.been.called
      if (controllerApproved) {
        expect(zapV2Stubs.estimateGasRepay).to.have.been.calledWithMatch(zapV2Expected.estimateGas)
      } else {
        expect(zapV2Stubs.estimateGasRepay).to.not.have.been.called
      }
    },
    afterSubmit: () => {
      expect(controllerApproval.setControllerApproval.callCount).to.equal(controllerApproved ? 0 : 1)
      expect(zapV2Stubs.repay).to.have.been.calledOnce
      expect(zapV2Stubs.estimateGasRepay).to.have.been.calledWithMatch(zapV2Expected.estimateGas)
      expect(zapV2Stubs.repay).to.have.been.calledWithMatch(zapV2Expected.submit)
      expect(zapV2Stubs.repayApprove).to.not.have.been.called
      expect(unleveragedStubs.fullRepay).to.not.have.been.called
    },
  }
  return { unleveraged, deleverage, zapV2 }[implementation]
}
