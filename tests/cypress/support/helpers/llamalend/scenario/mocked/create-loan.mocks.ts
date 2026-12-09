import { BigNumber } from 'bignumber.js'
import type { Hex } from 'viem'
import { isLendMarket } from '@/llamalend/llama.utils'
import { oneAddress, oneDecimal, oneFloat, oneInt } from '@cy/support/generators'
import { TEST_TX_HASH } from '@cy/support/helpers/test-account'
import { MarketVersion } from '@evm-ui/types/market'
import { decimal } from '@ui/lib/decimal'
import { seedLendMarketSolvencyQueries } from '../../query-cache.helpers'
import { createIsApprovedStub, createStub, createSyncStub, createTransactionStub } from '../../test-stub.utils'
import { createLoanAssert } from './assert/create-loan'
import { createMockLlamaApi, createMockMintMarket, MOCK_CHAIN_ID } from './llama-api.mocks'
import {
  DEFAULT_COLLATERAL_ADDRESS,
  DEFAULT_USER_BORROWED,
  leverageMetrics,
  mockRouterRoutes,
  oneAprPair,
  ROUTE_MIN_RECV,
  routeMeta,
  routeMutationMeta,
  seedMarketBalances,
  createMockLendLoanMarket,
  createControllerApprovalStubs,
} from './shared.mocks'

export const createCreateLoanScenario = ({
  presetRange = 50,
  approved = true,
  leverage = false,
  routeCalldata,
  controllerApproved = true,
  marketVersion = MarketVersion.v1,
}: {
  presetRange?: number
  approved?: boolean
  leverage?: boolean
  routeCalldata?: Hex
  controllerApproved?: boolean
  marketVersion?: MarketVersion
}) => {
  const collateral = oneDecimal(0.05, 1.2, 3)
  const borrow = oneDecimal(5, 140, 2)
  const collateralAddress = DEFAULT_COLLATERAL_ADDRESS
  const lowPrice = oneDecimal(900, 2300, 2)
  const createLoanApprove = createTransactionStub(TEST_TX_HASH)
  const createLoanLeverageApprove = createTransactionStub(TEST_TX_HASH)
  const controllerApproval = createControllerApprovalStubs(controllerApproved)
  const maxLeverage = oneDecimal(1.5, 10, 2)

  const normalStubs = {
    createLoanHealth: createStub(oneDecimal(1, 98, 2)),
    createLoanPrices: createStub([
      decimal(new BigNumber(lowPrice).plus(oneFloat(40, 800)).decimalPlaces(2))!,
      lowPrice,
    ]),
    createLoanMaxRecv: createStub(decimal(new BigNumber(borrow).plus(oneFloat(10, 400)).decimalPlaces(2))!),
    createLoanIsApproved: approved ? createStub(true) : createIsApprovedStub(createLoanApprove),
    estimateGasCreateLoan: createStub(`${oneInt(80_000, 220_000)}`),
    createLoan: createTransactionStub(TEST_TX_HASH),
    createLoanApprove,
    estimateGasCreateLoanApprove: createStub(`${oneInt(70_000, 200_000)}`),
    createLoanExpectedCollateral: createStub(leverageMetrics()),
    createLoanPriceImpact: createStub(oneDecimal(0.01, 1, 3)),
    maxLeverage: createStub(maxLeverage),
  } as const

  const leverageStubs = {
    createLoanExpectedMetrics: createStub({
      health: oneDecimal(1, 98, 2),
      prices: [decimal(new BigNumber(lowPrice).plus(oneFloat(40, 800)).decimalPlaces(2))!, lowPrice],
      priceImpact: oneDecimal(0.01, 1, 3),
      bands: [oneInt(1, 5), oneInt(6, 15)],
    }),
    createLoanMaxRecv: createStub({
      maxDebt: decimal(new BigNumber(borrow).plus(oneFloat(10, 400)).decimalPlaces(2))!,
      maxTotalCollateral: decimal(new BigNumber(collateral).plus(oneFloat(0.1, 2)).decimalPlaces(3))!,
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

  seedMarketBalances(collateralAddress)

  if (leverage) mockRouterRoutes(routeCalldata)

  const leverageZapV2 = {
    hasLeverage: () => true,
    isControllerApproved: controllerApproval.isControllerApproved,
    setControllerApproval: controllerApproval.setControllerApproval,
    maxLeverage: leverageStubs.maxLeverage,
    createLoanExpectedMetrics: leverageStubs.createLoanExpectedMetrics,
    createLoanMaxRecv: leverageStubs.createLoanMaxRecv,
    createLoanIsApproved: leverageStubs.createLoanIsApproved,
    createLoanApprove: leverageStubs.createLoanApprove,
    createLoan: leverageStubs.createLoan,
    createLoanExpectedCollateral: leverageStubs.createLoanExpectedCollateral,
    calcMinRecv: leverageStubs.calcMinRecv,
    estimateGas: {
      setControllerApproval: controllerApproval.estimateGasSetControllerApproval,
      createLoan: leverageStubs.estimateGasCreateLoan,
      createLoanApprove: leverageStubs.estimateGasCreateLoanApprove,
    },
  }

  const expectedRoute = { ...routeMeta, calldata: routeCalldata ?? routeMeta.calldata }
  const expectedMutationRoute = { ...routeMutationMeta, calldata: expectedRoute.calldata }
  const leverageExpected = {
    query: { userCollateral: collateral, userBorrowed: DEFAULT_USER_BORROWED, debt: borrow, range: presetRange },
    estimateGas: { userCollateral: collateral, debt: borrow, range: presetRange, ...expectedMutationRoute },
    maxRecv: { userCollateral: collateral, range: presetRange },
    isApproved: { userCollateral: collateral },
    estimateGasApprove: { userCollateral: collateral },
    approve: { userCollateral: collateral },
    submit: { userCollateral: collateral, debt: borrow, range: presetRange, ...expectedMutationRoute },
    expectedCollateral: { userCollateral: collateral, debt: borrow, ...expectedRoute },
    expectedMetrics: { userCollateral: collateral, debt: borrow, range: presetRange, ...expectedRoute },
  } as const
  const normalExpected = {
    query: [collateral, borrow, presetRange] as const,
    estimateGas: [collateral, borrow, presetRange] as const,
    maxRecv: [collateral, presetRange] as const,
    isApproved: [collateral] as const,
    estimateGasApprove: [collateral] as const,
    approve: [collateral] as const,
    submit: [collateral, borrow, presetRange] as const,
  } as const

  const market = leverage
    ? createMockLendLoanMarket({
        version: marketVersion,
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
        leverage: { maxLeverage: leverageStubs.maxLeverage },
        leverageZapV2,
        stats: { parameters: createStub(oneAprPair()) },
        userState: createStub({ collateral: '0', stablecoin: '0', debt: '0' }),
      })
    : createMockMintMarket({
        version: marketVersion,
        collateral: collateralAddress,
        controller: oneAddress(),
        stats: { parameters: createStub(oneAprPair()) },
        userState: createStub({ collateral: '0', stablecoin: '0', debt: '0' }),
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
      })

  if (isLendMarket(market)) seedLendMarketSolvencyQueries({ chainId: MOCK_CHAIN_ID, market, solvencyPercent: 100 })

  return {
    collateral,
    borrow,
    market,
    llamaApi: createMockLlamaApi(market),
    controllerApproved,
    assert: createLoanAssert({
      leverage,
      approved,
      controllerApproved,
      controllerApproval,
      collateral,
      normalStubs,
      leverageStubs,
      normalExpected,
      leverageExpected,
    }),
  }
}
