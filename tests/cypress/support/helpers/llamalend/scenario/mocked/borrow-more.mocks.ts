import type { Hex } from 'viem'
import { isLendMarket } from '@/llamalend/llama.utils'
import { oneDecimal, oneInt } from '@cy/support/generators'
import { TEST_TX_HASH } from '@cy/support/helpers/test-account'
import { decimalSum } from '@ui/lib/decimal'
import { getLeverageMode } from '../../forms/create-loan.helpers'
import { isLeveragedBorrowMoreAvailable, type LoanKind } from '../../kinds'
import { seedLendMarketSolvencyQueries } from '../../query-cache.helpers'
import { createIsApprovedStub, createStub, createSyncStub, createTransactionStub } from '../../test-stub.utils'
import { borrowMoreAssert } from './assert/borrow-more'
import { createMockLlamaApi, MOCK_CHAIN_ID } from './llama-api.mocks'
import {
  createControllerApprovalStubs,
  createMockLoanMarket,
  DEFAULT_USER_BORROWED,
  leverageMetrics,
  mockRouterRoutes,
  oneRatePair,
  ROUTE_MIN_RECV,
  routeMutationMeta,
} from './shared.mocks'

export const createBorrowMoreScenario = ({
  kind,
  leverageEnabled = false,
  approved = true,
  withCollateral = false,
  routeCalldata,
  controllerApproved = true,
  isBlocked = false,
}: {
  kind: LoanKind
  /** Whether the test case turns leverage on, only kinds with leveraged borrow more support it */
  leverageEnabled?: boolean
  approved?: boolean
  /** Whether the test case also adds collateral from the wallet */
  withCollateral?: boolean
  routeCalldata?: Hex
  controllerApproved?: boolean
  isBlocked?: boolean
}) => {
  const borrow = oneDecimal(1, 45, 2)
  const userCollateral = withCollateral ? oneDecimal(0.01, 0.5, 3) : undefined
  const collateral = userCollateral ?? '0'
  const expectedCurrentDebt = oneDecimal(10, 200, 2)
  const expectedFutureDebt = decimalSum(expectedCurrentDebt, borrow)

  const borrowMoreApprove = createTransactionStub(TEST_TX_HASH)
  const borrowMoreLeverageApprove = createTransactionStub(TEST_TX_HASH)
  const controllerApproval = createControllerApprovalStubs(controllerApproved)
  const unleveragedStubs = {
    parameters: createStub(oneRatePair()),
    estimateGasBorrowMore: createStub(oneInt(120_000, 240_000)),
    estimateGasBorrowMoreApprove: createStub(oneInt(90_000, 180_000)),
    borrowMoreHealth: createStub(oneDecimal(10, 65, 2)),
    borrowMoreMaxRecv: createStub(oneDecimal(100, 900, 2)),
    borrowMoreIsApproved: approved ? createStub(true) : createIsApprovedStub(borrowMoreApprove),
    borrowMore: createTransactionStub(TEST_TX_HASH),
    borrowMoreApprove,
    borrowMorePrices: createStub([oneDecimal(2500, 4200, 2), oneDecimal(2200, 3900, 2)]),
    loanExists: createStub(true),
    userPrices: createStub([oneDecimal(2500, 4200, 2), oneDecimal(2200, 3900, 2)]),
  } as const
  const zapV2Stubs = {
    parameters: unleveragedStubs.parameters,
    estimateGasBorrowMore: createStub(oneInt(120_000, 240_000)),
    estimateGasBorrowMoreApprove: createStub(oneInt(90_000, 180_000)),
    borrowMoreExpectedMetrics: createStub({
      health: oneDecimal(10, 65, 2),
      prices: [oneDecimal(2500, 4200, 2), oneDecimal(2200, 3900, 2)],
      priceImpact: oneDecimal(0.01, 1, 3),
    }),
    borrowMoreMaxRecv: createStub({
      maxDebt: oneDecimal(100, 900, 2),
      maxTotalCollateral: oneDecimal(1, 4, 3),
      userCollateral: collateral,
      collateralFromUserBorrowed: DEFAULT_USER_BORROWED,
      collateralFromMaxDebt: oneDecimal(0.01, 0.5, 3),
      avgPrice: oneDecimal(900, 2300, 2),
    }),
    borrowMoreIsApproved: approved ? createStub(true) : createIsApprovedStub(borrowMoreLeverageApprove),
    borrowMore: createTransactionStub(TEST_TX_HASH),
    borrowMoreApprove: borrowMoreLeverageApprove,
    borrowMoreExpectedCollateral: createStub(leverageMetrics()),
    borrowMoreFutureLeverage: createStub(oneDecimal(1.1, 6, 2)),
    maxLeverage: createStub(oneDecimal(1.5, 10, 2)),
    calcMinRecv: createSyncStub(ROUTE_MIN_RECV),
    loanExists: unleveragedStubs.loanExists,
    userPrices: unleveragedStubs.userPrices,
  } as const

  if (leverageEnabled) mockRouterRoutes(routeCalldata)

  const leverageZapV2 = {
    hasLeverage: () => true,
    isControllerApproved: controllerApproval.isControllerApproved,
    setControllerApproval: controllerApproval.setControllerApproval,
    maxLeverage: zapV2Stubs.maxLeverage,
    borrowMoreExpectedMetrics: zapV2Stubs.borrowMoreExpectedMetrics,
    borrowMoreMaxRecv: zapV2Stubs.borrowMoreMaxRecv,
    borrowMoreIsApproved: zapV2Stubs.borrowMoreIsApproved,
    borrowMoreApprove: zapV2Stubs.borrowMoreApprove,
    borrowMore: zapV2Stubs.borrowMore,
    borrowMoreExpectedCollateral: zapV2Stubs.borrowMoreExpectedCollateral,
    borrowMoreFutureLeverage: zapV2Stubs.borrowMoreFutureLeverage,
    calcMinRecv: zapV2Stubs.calcMinRecv,
    estimateGas: {
      setControllerApproval: controllerApproval.estimateGasSetControllerApproval,
      borrowMore: zapV2Stubs.estimateGasBorrowMore,
      borrowMoreApprove: zapV2Stubs.estimateGasBorrowMoreApprove,
    },
  }
  const expectedRoute = { ...routeMutationMeta, calldata: routeCalldata ?? routeMutationMeta.calldata }
  const zapV2Expected = {
    metrics: { userCollateral: collateral, userBorrowed: DEFAULT_USER_BORROWED, dDebt: borrow, debt: borrow },
    maxRecv: { userCollateral: collateral },
    isApproved: { userCollateral: collateral },
    estimateGasApprove: { userCollateral: collateral },
    approve: { userCollateral: collateral },
    estimateGas: {
      userCollateral: collateral,
      userBorrowed: DEFAULT_USER_BORROWED,
      dDebt: borrow,
      debt: borrow,
      ...expectedRoute,
    },
    submit: {
      userCollateral: collateral,
      userBorrowed: DEFAULT_USER_BORROWED,
      dDebt: borrow,
      debt: borrow,
      ...expectedRoute,
    },
    expectedCollateral: {
      userCollateral: collateral,
      userBorrowed: DEFAULT_USER_BORROWED,
      dDebt: borrow,
      debt: borrow,
      ...expectedRoute,
    },
  } as const
  const unleveragedExpected = {
    health: [collateral, borrow] as const,
    maxRecv: [collateral] as const,
    isApproved: [collateral] as const,
    estimateGasApprove: [collateral] as const,
    approve: [collateral] as const,
    estimateGas: [collateral, borrow] as const,
    submit: [collateral, borrow] as const,
  } as const
  const loan = {
    estimateGas: {
      borrowMore: unleveragedStubs.estimateGasBorrowMore,
      borrowMoreApprove: unleveragedStubs.estimateGasBorrowMoreApprove,
    },
    borrowMoreHealth: unleveragedStubs.borrowMoreHealth,
    borrowMoreMaxRecv: unleveragedStubs.borrowMoreMaxRecv,
    borrowMoreIsApproved: unleveragedStubs.borrowMoreIsApproved,
    borrowMoreApprove: unleveragedStubs.borrowMoreApprove,
    borrowMore: unleveragedStubs.borrowMore,
    borrowMorePrices: unleveragedStubs.borrowMorePrices,
  }
  const { market, testMarket, rates } = createMockLoanMarket({
    kind,
    loan,
    leverageZapV2,
    parameters: unleveragedStubs.parameters,
    userState: createStub({ collateral: '1', stablecoin: '0', debt: expectedCurrentDebt }),
    userHealth: createStub(oneDecimal(20, 80, 2)),
    loanExists: unleveragedStubs.loanExists,
    userPrices: unleveragedStubs.userPrices,
  })

  if (isLendMarket(market)) seedLendMarketSolvencyQueries({ chainId: MOCK_CHAIN_ID, market, solvencyPercent: 100 })

  const leverageMode = getLeverageMode(isLeveragedBorrowMoreAvailable(testMarket), leverageEnabled)
  return {
    inputs: { debt: borrow, userCollateral, leverageMode, waitForRoutes: leverageEnabled && !isBlocked },
    details: { expectedCurrentDebt, expectedFutureDebt, leverageMode, borrowedSymbol: 'crvUSD' },
    market,
    llamaApi: createMockLlamaApi(market),
    controllerApproved,
    assert: borrowMoreAssert({
      leverageEnabled,
      approved,
      controllerApproved,
      controllerApproval,
      unleveragedStubs: { ...unleveragedStubs, rates },
      zapV2Stubs,
      unleveragedExpected,
      zapV2Expected,
    }),
  }
}
