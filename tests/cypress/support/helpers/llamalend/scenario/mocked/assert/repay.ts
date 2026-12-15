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
  normalStubs,
  deleverageStubs,
  zapV2Stubs,
  normalExpected,
  deleverageExpected,
  zapV2Expected,
}: {
  implementation: RepayImplementation
  full: boolean
  approved: boolean
  controllerApproved: boolean
  controllerApproval: ControllerApproval
  normalStubs: Stubs
  deleverageStubs: Stubs
  zapV2Stubs: Stubs
  normalExpected: Record<string, readonly unknown[]>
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
          expect(normalStubs.repayIsApproved).to.not.have.been.called
          expect(normalStubs.fullRepayIsApproved).to.have.been.calledWithExactly(TEST_ADDRESS)
          if (approved) {
            expect(normalStubs.estimateGasFullRepay).to.have.been.calledWithExactly(TEST_ADDRESS)
            expect(normalStubs.estimateGasFullRepayApprove).to.not.have.been.called
          } else {
            expect(normalStubs.estimateGasFullRepayApprove).to.have.been.calledWithExactly(TEST_ADDRESS)
          }
          expect(normalStubs.fullRepay).to.not.have.been.called
        },
        afterSubmit: () => {
          expect(normalStubs.fullRepay).to.have.been.calledOnceWithExactly()
          expect(normalStubs.repay).to.not.have.been.called
          expect(normalStubs.repayApprove).to.not.have.been.called
          if (approved) {
            expect(normalStubs.fullRepayApprove).to.not.have.been.called
          } else {
            expect(normalStubs.fullRepayApprove).to.have.been.calledOnceWithExactly()
          }
        },
      }
    : {
        beforeSubmit: () => {
          checkNoControllerApproval()
          expect(normalStubs.rates).to.have.been.called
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
        afterSubmit: () => {
          expect(normalStubs.estimateGasRepay).to.have.been.calledWithExactly(...normalExpected.estimateGas)
          expect(normalStubs.repay).to.have.been.calledOnceWithExactly(...normalExpected.submit)
          expect(normalStubs.fullRepay).to.not.have.been.called
          if (approved) {
            expect(normalStubs.repayApprove).to.not.have.been.called
          } else {
            expect(normalStubs.repayApprove).to.have.been.calledWithExactly(...normalExpected.approve)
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
      expect(normalStubs.repayIsApproved).to.not.have.been.called
    },
    afterSubmit: () => {
      expect(deleverageStubs.repay).to.have.been.calledOnceWithExactly(...deleverageExpected.submit)
      expect(normalStubs.repay).to.not.have.been.called
      expect(normalStubs.fullRepay).to.not.have.been.called
      expect(normalStubs.repayApprove).to.not.have.been.called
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
      expect(normalStubs.fullRepay).to.not.have.been.called
    },
  }
  return { unleveraged, deleverage, zapV2 }[implementation]
}
