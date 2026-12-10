import type { Hex } from 'viem'
import { getTokens } from '@/llamalend/llama.utils'
import { oneDecimal, oneInt } from '@cy/support/generators'
import { TEST_ADDRESS, TEST_TX_HASH } from '@cy/support/helpers/test-account'
import { MarketType } from '@evm-ui/types/market'
import { CRVUSD_ADDRESS } from '@evm-ui/utils'
import { assert } from '@primitives/objects.utils'
import { decimalMinus, decimalSum } from '@ui/lib/decimal'
import { byMarketType, getRepayFromCollateral, type LoanKind } from '../../kinds'
import { createIsApprovedStub, createStub, createSyncStub, createTransactionStub } from '../../test-stub.utils'
import { repayAssert } from './assert/repay'
import { createMockLlamaApi } from './llama-api.mocks'
import {
  createControllerApprovalStubs,
  createMockLoanMarket,
  DEFAULT_USER_BORROWED,
  type FormOutcome,
  expectedBorrowedMetrics,
  mockRouterRoutes,
  oneRatePair,
  ROUTE_MIN_RECV,
  routeMeta,
  routeMutationMeta,
} from './shared.mocks'

/** Where the repaid debt comes from: the wallet, or the position collateral sold through the kind's zap */
type RepayFrom = 'wallet' | 'collateral'

/** How the form repays: from the wallet, with the legacy mint deleverage zap, or through a ZapV2 */
export type RepayImplementation = 'unleveraged' | 'deleverage' | 'zapV2'

const getImplementation = (kind: LoanKind, repayFrom: RepayFrom): RepayImplementation =>
  repayFrom === 'wallet'
    ? 'unleveraged'
    : assert(getRepayFromCollateral(kind), `${kind} markets can't repay from the position collateral`)

export const createRepayScenario = ({
  kind,
  repayFrom = 'wallet',
  full = false,
  approved = true,
  routeCalldata,
  controllerApproved = true,
  outcome = 'submits',
}: {
  kind: LoanKind
  repayFrom?: RepayFrom
  /** Repays the whole debt, which closes the position */
  full?: boolean
  approved?: boolean
  routeCalldata?: Hex
  controllerApproved?: boolean
  outcome?: FormOutcome
}) => {
  const implementation = getImplementation(kind, repayFrom)
  const routed = implementation === 'zapV2'
  const partialRepay = oneDecimal(0.5, 20, 2)
  const collateral = oneDecimal(0.05, 2, 3)
  // more than the repaid collateral, so the position keeps some and its LTV stays defined
  const positionCollateral = decimalSum(collateral, oneDecimal(0.05, 2, 3))
  const currentDebt = decimalSum(partialRepay, oneDecimal(0.5, 50, 2))
  const borrow = full ? currentDebt : partialRepay
  const expectedBorrowed = {
    ...expectedBorrowedMetrics(),
    totalBorrowed: oneDecimal(0.1, Math.max(0.2, Number(currentDebt) - 0.1), 2),
  }
  const repayApproveStub = createTransactionStub(TEST_TX_HASH)
  const fullRepayApproveStub = createTransactionStub(TEST_TX_HASH)
  const controllerApproval = createControllerApprovalStubs(controllerApproved)
  const prices = () => createStub([oneDecimal(2500, 4200, 2), oneDecimal(2200, 3900, 2)])

  const normalStubs = {
    parameters: createStub(oneRatePair()),
    estimateGasRepay: createStub(oneInt(120_000, 260_000)),
    estimateGasRepayApprove: createStub(oneInt(90_000, 180_000)),
    repayHealth: createStub(oneDecimal(30, 95, 2)),
    repayPrices: prices(),
    repayIsApproved: approved ? createStub(true) : createIsApprovedStub(repayApproveStub),
    repayApprove: repayApproveStub,
    repay: createTransactionStub(TEST_TX_HASH),
    estimateGasFullRepay: createStub(oneInt(120_000, 260_000)),
    estimateGasFullRepayApprove: createStub(oneInt(90_000, 180_000)),
    fullRepayIsApproved: approved ? createStub(true) : createIsApprovedStub(fullRepayApproveStub),
    fullRepayApprove: fullRepayApproveStub,
    fullRepay: createTransactionStub(TEST_TX_HASH),
    repayFutureLeverage: createStub(oneDecimal(1.1, 6, 2)),
    loanExists: createStub(true),
    userPrices: prices(),
  } as const
  const deleverageStubs = {
    repayStablecoins: createStub({ stablecoins: expectedBorrowed.totalBorrowed, routeIdx: oneInt(0, 5) }),
    isAvailable: createStub(true),
    isFullRepayment: createStub(full),
    repayHealth: createStub(oneDecimal(30, 95, 2)),
    repayPrices: prices(),
    priceImpact: createStub(oneDecimal(0.01, 1, 3)),
    estimateGasRepay: createStub(oneInt(120_000, 260_000)),
    repay: createTransactionStub(TEST_TX_HASH),
  } as const
  const zapV2Stubs = {
    estimateGasRepay: createStub(oneInt(120_000, 260_000)),
    estimateGasRepayApprove: createStub(oneInt(90_000, 180_000)),
    repayExpectedMetrics: createStub({
      health: oneDecimal(30, 95, 2),
      prices: [oneDecimal(2500, 4200, 2), oneDecimal(2200, 3900, 2)],
      priceImpact: oneDecimal(0.01, 1, 3),
    }),
    repayIsApproved: createStub(true),
    repayIsAvailable: createStub(true),
    repayIsFull: createStub(full),
    repayApprove: createTransactionStub(TEST_TX_HASH),
    repay: createTransactionStub(TEST_TX_HASH),
    repayExpectedBorrowed: createStub(expectedBorrowed),
    repayFutureLeverage: createStub(oneDecimal(1.1, 6, 2)),
    calcMinRecv: createSyncStub(ROUTE_MIN_RECV),
  } as const

  if (implementation === 'zapV2') mockRouterRoutes(routeCalldata)

  const { market, leverageSlippage, rates } = createMockLoanMarket({
    kind,
    loan: {
      estimateGas: {
        repay: normalStubs.estimateGasRepay,
        repayApprove: normalStubs.estimateGasRepayApprove,
        fullRepay: normalStubs.estimateGasFullRepay,
        fullRepayApprove: normalStubs.estimateGasFullRepayApprove,
      },
      repayHealth: normalStubs.repayHealth,
      repayPrices: normalStubs.repayPrices,
      repayIsApproved: normalStubs.repayIsApproved,
      repayApprove: normalStubs.repayApprove,
      repay: normalStubs.repay,
      fullRepayIsApproved: normalStubs.fullRepayIsApproved,
      fullRepayApprove: normalStubs.fullRepayApprove,
      fullRepay: normalStubs.fullRepay,
      repayFutureLeverage: normalStubs.repayFutureLeverage,
    },
    deleverage: { ...deleverageStubs, estimateGas: { repay: deleverageStubs.estimateGasRepay } },
    leverageZapV2: {
      ...zapV2Stubs,
      isControllerApproved: controllerApproval.isControllerApproved,
      setControllerApproval: controllerApproval.setControllerApproval,
      estimateGas: {
        repay: zapV2Stubs.estimateGasRepay,
        repayApprove: zapV2Stubs.estimateGasRepayApprove,
        setControllerApproval: controllerApproval.estimateGasSetControllerApproval,
      },
    },
    parameters: normalStubs.parameters,
    userState: createStub({ collateral: positionCollateral, stablecoin: '0', debt: currentDebt }),
    userHealth: createStub(oneDecimal(20, 80, 2)),
    loanExists: normalStubs.loanExists,
    userPrices: normalStubs.userPrices,
  })

  // mint markets take the repaid debt as is, lend markets take it in an object
  const repayArgs = byMarketType(kind, { [MarketType.Mint]: [borrow], [MarketType.Lend]: [{ debt: borrow }] })
  const expectedRoute = { ...routeMutationMeta, calldata: routeCalldata ?? routeMutationMeta.calldata }
  const zapV2Args = { stateCollateral: collateral, userCollateral: DEFAULT_USER_BORROWED, ...expectedRoute }
  const { collateralToken } = getTokens(market)
  const fromCollateral = repayFrom === 'collateral'
  return {
    repayToken: {
      ...(fromCollateral
        ? { symbol: collateralToken.symbol, tokenAddress: collateralToken.address }
        : { symbol: 'crvUSD', tokenAddress: CRVUSD_ADDRESS }),
      // only kinds that can repay from the position collateral let the user pick the token
      hasRepayTokenDropdown: !!getRepayFromCollateral(kind),
    },
    // the amount is in the repay token
    inputs: { amount: fromCollateral ? collateral : borrow, waitForRoutes: routed && outcome === 'submits' },
    details: {
      debt: {
        current: currentDebt,
        future: full
          ? ('0' as const)
          : decimalMinus(currentDebt, fromCollateral ? expectedBorrowed.totalBorrowed : borrow),
        symbol: 'crvUSD',
      },
      // the legacy mint deleverage has no leverage value, so it shows no leverage details
      leverageEnabled: routed,
      closesPosition: full,
    },
    market,
    llamaApi: createMockLlamaApi(market),
    controllerApproved,
    assert: repayAssert({
      implementation,
      full,
      approved,
      controllerApproved,
      controllerApproval,
      normalStubs: { ...normalStubs, rates },
      deleverageStubs,
      zapV2Stubs,
      normalExpected: {
        health: byMarketType(kind, {
          [MarketType.Mint]: [borrow, false],
          [MarketType.Lend]: [{ debt: borrow, full: false }],
        }),
        prices: byMarketType(kind, { [MarketType.Mint]: [borrow, TEST_ADDRESS], [MarketType.Lend]: repayArgs }),
        isApproved: [borrow],
        estimateGas: repayArgs,
        estimateGasApprove: [borrow],
        approve: [borrow],
        submit: repayArgs,
      },
      deleverageExpected: {
        stablecoins: [collateral],
        withAddress: [collateral, TEST_ADDRESS],
        health: [collateral, false],
        priceImpact: [collateral],
        submit: [collateral, leverageSlippage],
      },
      zapV2Expected: {
        metrics: {
          stateCollateral: collateral,
          userCollateral: DEFAULT_USER_BORROWED,
          // the price range is skipped when the repay closes the position, so only the liquidation buffer health is loaded
          healthIsFull: !full,
          address: TEST_ADDRESS,
          ...routeMeta,
          calldata: expectedRoute.calldata,
        },
        estimateGas: zapV2Args,
        submit: zapV2Args,
        expectedBorrowed: zapV2Args,
      },
    }),
  }
}
