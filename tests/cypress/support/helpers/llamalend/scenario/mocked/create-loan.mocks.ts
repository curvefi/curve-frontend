import { BigNumber } from 'bignumber.js'
import type { Hex } from 'viem'
import { isLendMarket } from '@/llamalend/llama.utils'
import { oneDecimal, oneFloat, oneInt } from '@cy/support/generators'
import { TEST_TX_HASH } from '@cy/support/helpers/test-account'
import { assert } from '@primitives/objects.utils'
import { decimal } from '@ui/lib/decimal'
import { getLeverageToggle } from '../../forms/create-loan.helpers'
import { getLeverageType, type LoanKind } from '../../kinds'
import { seedLendMarketSolvencyQueries } from '../../query-cache.helpers'
import { createIsApprovedStub, createStub, createSyncStub, createTransactionStub } from '../../test-stub.utils'
import { createLoanAssert } from './assert/create-loan'
import { createMockLlamaApi, MOCK_CHAIN_ID } from './llama-api.mocks'
import {
  createControllerApprovalStubs,
  createMockLoanMarket,
  DEFAULT_USER_BORROWED,
  type FormOutcome,
  leverageMetrics,
  mockRouterRoutes,
  oneAprPair,
  ROUTE_MIN_RECV,
  routeMeta,
  routeMutationMeta,
} from './shared.mocks'

/** How the form creates the loan: on the market, through the legacy mint V0 zap or through a ZapV2 */
export type CreateLoanImplementation = 'unleveraged' | 'V0' | 'zapV2'

const getImplementation = (kind: LoanKind, withLeverage: boolean): CreateLoanImplementation => {
  if (!withLeverage) return 'unleveraged'
  const leverageType = assert(getLeverageType(kind), `${kind} markets have no leverage`)
  return leverageType === 'v0' ? 'V0' : 'zapV2'
}

export const createCreateLoanScenario = ({
  kind,
  withLeverage = false,
  presetRange = 50,
  approved = true,
  routeCalldata,
  controllerApproved = true,
  outcome = 'submits',
}: {
  kind: LoanKind
  /** Whether the test case turns leverage on, the kind decides how the leverage works */
  withLeverage?: boolean
  presetRange?: number
  approved?: boolean
  routeCalldata?: Hex
  controllerApproved?: boolean
  outcome?: FormOutcome
}) => {
  const implementation = getImplementation(kind, withLeverage)
  const routed = implementation === 'zapV2'
  const collateral = oneDecimal(0.05, 1.2, 3)
  const borrow = oneDecimal(5, 140, 2)
  const lowPrice = oneDecimal(900, 2300, 2)
  const prices = [decimal(new BigNumber(lowPrice).plus(oneFloat(40, 800)).decimalPlaces(2))!, lowPrice]
  const maxDebt = decimal(new BigNumber(borrow).plus(oneFloat(10, 400)).decimalPlaces(2))!
  const maxTotalCollateral = decimal(new BigNumber(collateral).plus(oneFloat(0.1, 2)).decimalPlaces(3))!
  const createLoanApprove = createTransactionStub(TEST_TX_HASH)
  const createLoanLeverageApprove = createTransactionStub(TEST_TX_HASH)
  const controllerApproval = createControllerApprovalStubs(controllerApproved)
  const maxLeverage = oneDecimal(1.5, 10, 2)

  const normalStubs = {
    createLoanHealth: createStub(oneDecimal(1, 98, 2)),
    createLoanPrices: createStub(prices),
    createLoanMaxRecv: createStub(maxDebt),
    createLoanIsApproved: approved ? createStub(true) : createIsApprovedStub(createLoanApprove),
    estimateGasCreateLoan: createStub(`${oneInt(80_000, 220_000)}`),
    createLoan: createTransactionStub(TEST_TX_HASH),
    createLoanApprove,
    estimateGasCreateLoanApprove: createStub(`${oneInt(70_000, 200_000)}`),
  } as const

  /** In llamalend.js the V0 leverage shares the approval methods of the market */
  const v0Stubs = {
    maxLeverage: createStub(maxLeverage),
    createLoanMaxRecv: createStub({ maxBorrowable: maxDebt, maxCollateral: maxTotalCollateral, leverage: maxLeverage }),
    createLoanCollateral: createStub({ collateral: maxTotalCollateral, leverage: oneDecimal(1.1, 6, 2) }),
    createLoanHealth: createStub(oneDecimal(1, 98, 2)),
    createLoanPrices: createStub(prices),
    priceImpact: createStub(oneDecimal(0.01, 1, 3)),
    estimateGasCreateLoan: createStub(`${oneInt(80_000, 220_000)}`),
    createLoan: createTransactionStub(TEST_TX_HASH),
  } as const

  const zapV2Stubs = {
    createLoanExpectedMetrics: createStub({
      health: oneDecimal(1, 98, 2),
      prices,
      priceImpact: oneDecimal(0.01, 1, 3),
      bands: [oneInt(1, 5), oneInt(6, 15)],
    }),
    createLoanMaxRecv: createStub({
      maxDebt,
      maxTotalCollateral,
      maxLeverage,
      userCollateral: collateral,
      collateralFromUserBorrowed: DEFAULT_USER_BORROWED,
      collateralFromMaxDebt: oneDecimal(0.01, 0.5, 3),
      avgPrice: lowPrice,
    }),
    createLoanIsApproved: approved ? createStub(true) : createIsApprovedStub(createLoanLeverageApprove),
    estimateGasCreateLoan: createStub(`${oneInt(80_000, 220_000)}`),
    createLoan: createTransactionStub(TEST_TX_HASH),
    createLoanApprove: createLoanLeverageApprove,
    estimateGasCreateLoanApprove: createStub(`${oneInt(70_000, 200_000)}`),
    createLoanExpectedCollateral: createStub(leverageMetrics()),
    maxLeverage: createStub(maxLeverage),
    calcMinRecv: createSyncStub(ROUTE_MIN_RECV),
  } as const

  if (implementation === 'zapV2') mockRouterRoutes(routeCalldata)

  const { market, leverageSlippage } = createMockLoanMarket({
    kind,
    loan: {
      estimateGas: {
        createLoan: normalStubs.estimateGasCreateLoan,
        createLoanApprove: normalStubs.estimateGasCreateLoanApprove,
      },
      createLoanHealth: normalStubs.createLoanHealth,
      createLoanPrices: normalStubs.createLoanPrices,
      createLoanMaxRecv: normalStubs.createLoanMaxRecv,
      createLoanIsApproved: normalStubs.createLoanIsApproved,
      createLoanApprove: normalStubs.createLoanApprove,
      createLoan: normalStubs.createLoan,
    },
    leverage: {
      ...v0Stubs,
      createLoanIsApproved: normalStubs.createLoanIsApproved,
      createLoanApprove: normalStubs.createLoanApprove,
      estimateGas: {
        createLoan: v0Stubs.estimateGasCreateLoan,
        createLoanApprove: normalStubs.estimateGasCreateLoanApprove,
      },
    },
    leverageZapV2: {
      ...zapV2Stubs,
      isControllerApproved: controllerApproval.isControllerApproved,
      setControllerApproval: controllerApproval.setControllerApproval,
      estimateGas: {
        setControllerApproval: controllerApproval.estimateGasSetControllerApproval,
        createLoan: zapV2Stubs.estimateGasCreateLoan,
        createLoanApprove: zapV2Stubs.estimateGasCreateLoanApprove,
      },
    },
    parameters: createStub(oneAprPair()),
    userState: createStub({ collateral: '0', stablecoin: '0', debt: '0' }),
  })

  if (isLendMarket(market)) seedLendMarketSolvencyQueries({ chainId: MOCK_CHAIN_ID, market, solvencyPercent: 100 })

  const expectedRoute = { ...routeMeta, calldata: routeCalldata ?? routeMeta.calldata }
  const expectedMutationRoute = { ...routeMutationMeta, calldata: expectedRoute.calldata }
  const leverage = getLeverageToggle(!!getLeverageType(kind), withLeverage)
  return {
    outcome,
    inputs: { collateral, borrow, leverage, waitForRoutes: routed && outcome === 'submits' },
    details: { leverage },
    market,
    llamaApi: createMockLlamaApi(market),
    controllerApproved,
    assert: createLoanAssert({
      implementation,
      approved,
      controllerApproved,
      controllerApproval,
      normalStubs,
      v0Stubs,
      zapV2Stubs,
      normalExpected: {
        query: [collateral, borrow, presetRange],
        maxRecv: [collateral, presetRange],
        isApproved: [collateral],
        estimateGasApprove: [collateral],
        approve: [collateral],
      },
      v0Expected: {
        maxRecv: [collateral, presetRange],
        expectedCollateral: [collateral, borrow],
        priceImpact: [collateral, borrow],
        submit: [collateral, borrow, presetRange, leverageSlippage],
      },
      zapV2Expected: {
        estimateGas: { userCollateral: collateral, debt: borrow, range: presetRange, ...expectedMutationRoute },
        maxRecv: { userCollateral: collateral, range: presetRange },
        isApproved: { userCollateral: collateral },
        estimateGasApprove: { userCollateral: collateral },
        approve: { userCollateral: collateral },
        submit: { userCollateral: collateral, debt: borrow, range: presetRange, ...expectedMutationRoute },
        expectedCollateral: { userCollateral: collateral, debt: borrow, ...expectedRoute },
        expectedMetrics: { userCollateral: collateral, debt: borrow, range: presetRange, ...expectedRoute },
      },
    }),
  }
}
