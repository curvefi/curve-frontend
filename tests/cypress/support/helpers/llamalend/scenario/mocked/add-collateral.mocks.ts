import { oneDecimal, oneInt } from '@cy/support/generators'
import { TEST_TX_HASH } from '@cy/support/helpers/test-account'
import { decimalSum } from '@ui/lib/decimal'
import type { LoanKind } from '../../kinds'
import { createIsApprovedStub, createStub, createTransactionStub } from '../../test-stub.utils'
import { addCollateralAssert } from './assert/add-collateral'
import { createMockLlamaApi } from './llama-api.mocks'
import { createMockLoanMarket, oneRatePair } from './shared.mocks'

export const createAddCollateralScenario = ({ kind, approved = true }: { kind: LoanKind; approved?: boolean }) => {
  const collateral = oneDecimal(0.01, 0.5, 3)
  const currentCollateral = oneDecimal(0.5, 5, 3)
  const approveStub = createTransactionStub(TEST_TX_HASH)
  const prices = () => createStub([oneDecimal(2500, 4200, 2), oneDecimal(2200, 3900, 2)])
  const stubs = {
    parameters: createStub(oneRatePair()),
    addCollateralIsApproved: approved ? createStub(true) : createIsApprovedStub(approveStub),
    addCollateralApprove: approveStub,
    addCollateralHealth: createStub(oneDecimal(30, 95, 2)),
    addCollateralPrices: prices(),
    addCollateralFutureLeverage: createStub(oneDecimal(1, 3, 2)),
    estimateGasAddCollateral: createStub(oneInt(120_000, 260_000)),
    estimateGasAddCollateralApprove: createStub(oneInt(40_000, 90_000)),
    addCollateral: createTransactionStub(TEST_TX_HASH),
  } as const

  const { market } = createMockLoanMarket({
    kind,
    loan: {
      addCollateralIsApproved: stubs.addCollateralIsApproved,
      addCollateralApprove: stubs.addCollateralApprove,
      addCollateralHealth: stubs.addCollateralHealth,
      addCollateralPrices: stubs.addCollateralPrices,
      addCollateralFutureLeverage: stubs.addCollateralFutureLeverage,
      addCollateral: stubs.addCollateral,
      estimateGas: {
        addCollateral: stubs.estimateGasAddCollateral,
        addCollateralApprove: stubs.estimateGasAddCollateralApprove,
      },
    },
    parameters: stubs.parameters,
    userState: createStub({ collateral: currentCollateral, stablecoin: '0', debt: oneDecimal(100, 1000, 2) }),
    userHealth: createStub(oneDecimal(20, 80, 2)),
    userPrices: prices(),
    loanExists: createStub(true),
  })

  return {
    collateral,
    currentCollateral,
    futureCollateral: decimalSum(currentCollateral, collateral),
    market,
    llamaApi: createMockLlamaApi(market),
    assert: addCollateralAssert({ approved, stubs, collateral }),
  }
}
