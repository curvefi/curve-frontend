/* eslint-disable @typescript-eslint/no-unused-expressions */
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import type { ScenarioAssert } from '../../types'
import type { createControllerApprovalStubs } from '../shared.mocks'

type Stubs = Record<string, unknown>
type ControllerApproval = ReturnType<typeof createControllerApprovalStubs>

/** Checks the llamalend.js calls of the create-loan form */
export const createLoanAssert = ({
  leverage,
  approved,
  controllerApproved,
  controllerApproval,
  collateral,
  normalStubs,
  leverageStubs,
  normalExpected,
  leverageExpected,
}: {
  leverage: boolean
  approved: boolean
  controllerApproved: boolean
  controllerApproval: ControllerApproval
  collateral: string
  normalStubs: Stubs
  leverageStubs: Stubs
  normalExpected: Record<string, readonly unknown[]>
  leverageExpected: Record<string, object>
}): ScenarioAssert => ({
  beforeSubmit: leverage
    ? () => {
        expect(controllerApproval.isControllerApproved).to.have.been.calledWithExactly(TEST_ADDRESS)
        expect(controllerApproval.setControllerApproval).to.not.have.been.called
        expect(leverageStubs.createLoan).to.not.have.been.called
        expect(leverageStubs.createLoanExpectedMetrics).to.have.been.calledWithMatch(leverageExpected.expectedMetrics)
        expect(leverageStubs.createLoanMaxRecv).to.have.been.calledWithMatch(leverageExpected.maxRecv)
        expect(leverageStubs.createLoanIsApproved).to.have.been.calledWithMatch(leverageExpected.isApproved)
        expect(leverageStubs.createLoanExpectedCollateral).to.have.been.calledWithMatch(
          leverageExpected.expectedCollateral,
        )
        if (!controllerApproved) {
          expect(leverageStubs.estimateGasCreateLoan).to.not.have.been.called
          expect(leverageStubs.estimateGasCreateLoanApprove).to.not.have.been.called
        } else if (approved) {
          expect(leverageStubs.estimateGasCreateLoan).to.have.been.calledWithMatch(leverageExpected.estimateGas)
          expect(leverageStubs.estimateGasCreateLoanApprove).to.not.have.been.called
        } else {
          expect(leverageStubs.estimateGasCreateLoanApprove).to.have.been.calledWithMatch(
            leverageExpected.estimateGasApprove,
          )
        }
      }
    : () => {
        expect(normalStubs.createLoanHealth).to.have.been.calledWithExactly(...normalExpected.query, false)
        expect(normalStubs.createLoanPrices).to.have.been.calledWithExactly(...normalExpected.query)
        expect(normalStubs.createLoanMaxRecv).to.have.been.calledWithExactly(...normalExpected.maxRecv)
        expect(normalStubs.createLoanIsApproved).to.have.been.calledWithExactly(...normalExpected.isApproved)
        if (approved) {
          expect(normalStubs.estimateGasCreateLoan).to.have.been.calledWithExactly(...normalExpected.estimateGas)
          expect(normalStubs.estimateGasCreateLoanApprove).to.not.have.been.called
        } else {
          expect(normalStubs.estimateGasCreateLoanApprove).to.have.been.calledWithExactly(
            ...normalExpected.estimateGasApprove,
          )
        }
      },
  afterSubmit: leverage
    ? () => {
        expect(controllerApproval.setControllerApproval.callCount).to.equal(controllerApproved ? 0 : 1)
        expect(leverageStubs.estimateGasCreateLoan).to.have.been.calledWithMatch(leverageExpected.estimateGas)
        if (approved) {
          expect(leverageStubs.createLoanApprove).to.not.have.been.called
        } else {
          expect(leverageStubs.createLoanApprove).to.have.been.calledWithMatch({ userCollateral: collateral })
        }
        expect(leverageStubs.createLoan).to.have.been.calledWithMatch(leverageExpected.submit)
      }
    : () => {
        expect(normalStubs.estimateGasCreateLoan).to.have.been.calledWithExactly(...normalExpected.estimateGas)
        if (approved) {
          expect(normalStubs.createLoanApprove).to.not.have.been.called
        } else {
          expect(normalStubs.createLoanApprove).to.have.been.calledWithExactly(...normalExpected.approve)
        }
        expect(normalStubs.createLoan).to.have.been.calledWithExactly(...normalExpected.submit)
      },
})
