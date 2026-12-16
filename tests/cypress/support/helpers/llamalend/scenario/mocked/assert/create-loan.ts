/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { ScenarioAssert } from '../../types'
import type { CreateLoanImplementation } from '../create-loan.mocks'
import type { createControllerApprovalStubs } from '../shared.mocks'

type Stubs = Record<string, unknown>
type ControllerApproval = ReturnType<typeof createControllerApprovalStubs>

/** Checks the llamalend.js calls of the create-loan form */
export const createLoanAssert = ({
  implementation,
  approved,
  controllerApproved,
  controllerApproval,
  unleveragedStubs,
  zapV0Stubs,
  zapV2Stubs,
  unleveragedExpected,
  zapV0Expected,
  zapV2Expected,
}: {
  implementation: CreateLoanImplementation
  approved: boolean
  controllerApproved: boolean
  controllerApproval: ControllerApproval
  unleveragedStubs: Stubs
  zapV0Stubs: Stubs
  zapV2Stubs: Stubs
  unleveragedExpected: Record<string, readonly unknown[]>
  zapV0Expected: Record<string, readonly unknown[]>
  zapV2Expected: Record<string, object>
}): ScenarioAssert => {
  const checkMarketApproval = (stubs: Stubs, estimateGas: readonly unknown[]) => {
    expect(unleveragedStubs.createLoanIsApproved).to.have.been.calledWithExactly(...unleveragedExpected.isApproved)
    if (approved) {
      expect(stubs.estimateGasCreateLoan).to.have.been.calledWithExactly(...estimateGas)
      expect(unleveragedStubs.estimateGasCreateLoanApprove).to.not.have.been.called
    } else {
      expect(unleveragedStubs.estimateGasCreateLoanApprove).to.have.been.calledWithExactly(
        ...unleveragedExpected.estimateGasApprove,
      )
    }
  }
  const checkMarketSubmit = (stubs: Stubs, submit: readonly unknown[]) => {
    expect(controllerApproval.isControllerApproved).to.not.have.been.called
    expect(stubs.estimateGasCreateLoan).to.have.been.calledWithExactly(...submit)
    if (approved) {
      expect(unleveragedStubs.createLoanApprove).to.not.have.been.called
    } else {
      expect(unleveragedStubs.createLoanApprove).to.have.been.calledWithExactly(...unleveragedExpected.approve)
    }
    expect(stubs.createLoan).to.have.been.calledWithExactly(...submit)
  }
  return {
    unleveraged: {
      beforeSubmit: () => {
        expect(unleveragedStubs.createLoanHealth).to.have.been.calledWithExactly(...unleveragedExpected.query, false)
        expect(unleveragedStubs.createLoanPrices).to.have.been.calledWithExactly(...unleveragedExpected.query)
        expect(unleveragedStubs.createLoanMaxRecv).to.have.been.calledWithExactly(...unleveragedExpected.maxRecv)
        checkMarketApproval(unleveragedStubs, unleveragedExpected.query)
      },
      afterSubmit: () => checkMarketSubmit(unleveragedStubs, unleveragedExpected.query),
    },
    zapV0: {
      beforeSubmit: () => {
        expect(unleveragedStubs.createLoan).to.not.have.been.called
        expect(zapV0Stubs.createLoan).to.not.have.been.called
        expect(zapV0Stubs.createLoanMaxRecv).to.have.been.calledWithExactly(...zapV0Expected.maxRecv)
        expect(zapV0Stubs.createLoanCollateral).to.have.been.calledWithExactly(...zapV0Expected.expectedCollateral)
        expect(zapV0Stubs.createLoanHealth).to.have.been.calledWithExactly(...unleveragedExpected.query, false)
        expect(zapV0Stubs.createLoanPrices).to.have.been.calledWithExactly(...unleveragedExpected.query)
        expect(zapV0Stubs.priceImpact).to.have.been.calledWithExactly(...zapV0Expected.priceImpact)
        checkMarketApproval(zapV0Stubs, zapV0Expected.submit)
      },
      afterSubmit: () => {
        checkMarketSubmit(zapV0Stubs, zapV0Expected.submit)
        expect(unleveragedStubs.createLoan).to.not.have.been.called
      },
    },
    zapV2: {
      beforeSubmit: () => {
        expect(controllerApproval.isControllerApproved).to.have.been.calledWithExactly(TEST_ADDRESS)
        expect(controllerApproval.setControllerApproval).to.not.have.been.called
        expect(zapV2Stubs.createLoan).to.not.have.been.called
        expect(zapV2Stubs.createLoanExpectedMetrics).to.have.been.calledWithMatch(zapV2Expected.expectedMetrics)
        expect(zapV2Stubs.createLoanMaxRecv).to.have.been.calledWithMatch(zapV2Expected.maxRecv)
        expect(zapV2Stubs.createLoanIsApproved).to.have.been.calledWithMatch(zapV2Expected.isApproved)
        expect(zapV2Stubs.createLoanExpectedCollateral).to.have.been.calledWithMatch(zapV2Expected.expectedCollateral)
        if (!controllerApproved) {
          expect(zapV2Stubs.estimateGasCreateLoan).to.not.have.been.called
          expect(zapV2Stubs.estimateGasCreateLoanApprove).to.not.have.been.called
        } else if (approved) {
          expect(zapV2Stubs.estimateGasCreateLoan).to.have.been.calledWithMatch(zapV2Expected.estimateGas)
          expect(zapV2Stubs.estimateGasCreateLoanApprove).to.not.have.been.called
        } else {
          expect(zapV2Stubs.estimateGasCreateLoanApprove).to.have.been.calledWithMatch(zapV2Expected.estimateGasApprove)
        }
      },
      afterSubmit: () => {
        expect(controllerApproval.setControllerApproval.callCount).to.equal(controllerApproved ? 0 : 1)
        expect(zapV2Stubs.estimateGasCreateLoan).to.have.been.calledWithMatch(zapV2Expected.estimateGas)
        if (approved) {
          expect(zapV2Stubs.createLoanApprove).to.not.have.been.called
        } else {
          expect(zapV2Stubs.createLoanApprove).to.have.been.calledWithMatch(zapV2Expected.approve)
        }
        expect(zapV2Stubs.createLoan).to.have.been.calledWithMatch(zapV2Expected.submit)
      },
    },
  }[implementation]
}
