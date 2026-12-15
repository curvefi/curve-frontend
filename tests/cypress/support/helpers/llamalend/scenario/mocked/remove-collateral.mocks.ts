import { oneDecimal, oneInt } from '@cy/support/generators'
import { TEST_TX_HASH } from '@cy/support/helpers/test-account'
import { decimalMinus } from '@ui/lib/decimal'
import type { LoanKind } from '../../kinds'
import { createStub, createTransactionStub } from '../../test-stub.utils'
import { removeCollateralAssert } from './assert/remove-collateral'
import { createMockLlamaApi } from './llama-api.mocks'
import { createMockLoanMarket, oneRatePair } from './shared.mocks'

export const createRemoveCollateralScenario = ({ kind }: { kind: LoanKind }) => {
  const collateral = oneDecimal(0.01, 0.5, 3)
  const currentCollateral = oneDecimal(1, 5, 3)
  const prices = () => createStub([oneDecimal(2500, 4200, 2), oneDecimal(2200, 3900, 2)])
  const estimateGasRemoveCollateral = createStub(oneInt(120_000, 260_000))
  const stubs = {
    parameters: createStub(oneRatePair()),
    maxRemovable: createStub(decimalMinus(currentCollateral, '0.5')),
    removeCollateralHealth: createStub(oneDecimal(10, 60, 2)),
    removeCollateralPrices: prices(),
    removeCollateralFutureLeverage: createStub(oneDecimal(1, 3, 2)),
    // lend markets estimate on `loan.estimateGas`, mint markets have their own method
    estimateGasRemoveCollateral,
    removeCollateral: createTransactionStub(TEST_TX_HASH),
  } as const

  const { market } = createMockLoanMarket({
    kind,
    loan: {
      maxRemovable: stubs.maxRemovable,
      removeCollateralHealth: stubs.removeCollateralHealth,
      removeCollateralPrices: stubs.removeCollateralPrices,
      removeCollateralFutureLeverage: stubs.removeCollateralFutureLeverage,
      removeCollateral: stubs.removeCollateral,
      removeCollateralEstimateGas: estimateGasRemoveCollateral,
      estimateGas: { removeCollateral: estimateGasRemoveCollateral },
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
    futureCollateral: decimalMinus(currentCollateral, collateral),
    market,
    llamaApi: createMockLlamaApi(market),
    assert: removeCollateralAssert({ stubs, collateral }),
  }
}
