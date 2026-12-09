import { getAddress, type Hex, zeroAddress } from 'viem'
import { LEVERAGE } from '@/llamalend/constants'
import { getMarketLeverageSlippage } from '@/llamalend/llama.utils'
import { ALIASES_ETHEREUM } from '@curvefi/llamalend-api/lib/constants/aliases'
import { oneAddress, oneDecimal } from '@cy/support/generators'
import { TEST_ADDRESS, TEST_TX_HASH } from '@cy/support/helpers/test-account'
import type { RoutesQuery } from '@evm-ui/queries/router-api/types'
import { MarketType } from '@evm-ui/types/market'
import { CRVUSD_ADDRESS } from '@evm-ui/utils'
import { toArray } from '@primitives/array.utils'
import { SLIPPAGE } from '@ui/features/forms/slippage/slippage.utils'
import { getLeverageType, getMarketType, getMarketVersion, type LoanKind } from '../../kinds'
import { oneMarketOfKind } from '../../markets.utils'
import { seedErc20BalanceForAddresses } from '../../query-cache.helpers'
import { createStub, createTransactionStub, type TestStub, type TestStubArg } from '../../test-stub.utils'
import { createMockLendMarket, createMockLendStats, createMockMintMarket, MOCK_CHAIN_ID } from './llama-api.mocks'

export const createControllerApprovalStubs = (approved = true) => {
  const setControllerApproval = createTransactionStub([TEST_TX_HASH])
  return {
    isControllerApproved: cy
      .stub()
      .callsFake(() => Promise.resolve(approved || setControllerApproval.callCount > 0)) as TestStub<
      readonly TestStubArg[],
      Promise<boolean>
    >,
    setControllerApproval,
    estimateGasSetControllerApproval: createStub('100000'),
  }
}

/** Seed token balances for both collateral and borrow (crvUSD) tokens so useReadContracts doesn't make real RPC calls */
export const seedMarketBalances = (collateralAddress: string) => {
  const balances = [
    { tokenAddress: collateralAddress, rawBalance: 10n ** 20n },
    { tokenAddress: CRVUSD_ADDRESS, rawBalance: 10n ** 22n },
  ] as const

  balances.forEach(({ tokenAddress, rawBalance }) =>
    seedErc20BalanceForAddresses({
      chainId: MOCK_CHAIN_ID,
      tokenAddress: getAddress(tokenAddress),
      addresses: [TEST_ADDRESS],
      rawBalance,
    }),
  )
}

export const generateMarketRates = () => ({
  borrowApr: oneDecimal(0.01, 0.3, 4),
  borrowApy: oneDecimal(0.01, 0.3, 4),
  lendApr: oneDecimal(0.01, 0.1, 4),
  lendApy: oneDecimal(0.01, 0.1, 4),
})

export const oneRatePair = () => ({
  rate: oneDecimal(0.01, 0.2, 4),
  future_rate: oneDecimal(0.01, 0.2, 4),
  rates: generateMarketRates(),
  future_rates: generateMarketRates(),
})

export const oneAprPair = () => ({
  rate: oneDecimal(0.01, 0.3, 4),
  future_rate: oneDecimal(0.01, 0.3, 4),
  rates: generateMarketRates(),
  future_rates: generateMarketRates(),
})

export const DEFAULT_LEVERAGE_SLIPPAGE = Number(SLIPPAGE[LEVERAGE].default)
export const DEFAULT_USER_BORROWED = '0' as const

const ROUTER_ADDRESS = oneAddress()
const ROUTER_CALLDATA = '0x1234' as const
const ROUTE_AMOUNT_OUT = `${10n ** 18n}` as const
const ROUTE_PRICE_IMPACT = oneDecimal(0.01, 1, 3)
export const ROUTE_MIN_RECV = oneDecimal(0.01, 1, 3)

export const routeMeta = {
  router: ROUTER_ADDRESS,
  calldata: ROUTER_CALLDATA,
  quote: { outAmount: ROUTE_AMOUNT_OUT, priceImpact: ROUTE_PRICE_IMPACT },
} as const

export const routeMutationMeta = { ...routeMeta, minRecv: ROUTE_MIN_RECV } as const

export const mockRouterRoutes = (calldata: Hex = ROUTER_CALLDATA) => {
  cy.intercept('GET', '**/api/router/v1/routes*', req => {
    const { router, amountIn, tokenIn, tokenOut } = req.query as Record<keyof RoutesQuery, string | string[]>
    req.reply({
      statusCode: 200,
      body: toArray(router).map(router => ({
        router,
        routerFeePercentage: ['curve', 'curve-solver'].includes(router) ? '0' : '0.15',
        amountIn: [amountIn],
        amountOut: [ROUTE_AMOUNT_OUT],
        gas: null,
        priceImpact: ROUTE_PRICE_IMPACT,
        createdAt: Date.now(),
        warnings: [],
        route: [
          {
            name: 'Mock route',
            tokenIn: [tokenIn],
            tokenOut: [tokenOut],
            protocol: 'curve',
            action: 'swap',
            args: {},
            chainId: MOCK_CHAIN_ID,
          },
        ],
        tx: { to: ROUTER_ADDRESS, data: calldata, from: TEST_ADDRESS, value: '0' },
      })),
    })
  }).as('routerRoutes')
}

type MockStub = TestStub<readonly TestStubArg[], unknown>

/**
 * Builds a llamalend.js market of the kind around the form's stubs. It reuses a real catalog market of the kind, so the
 * library itself picks the zap from the market id and the real aliases, like `getZapAddress` does on chain.
 */
/** What the test case expects from the form: submitting, or blocking a route whose calldata is over the zap limit */
export type FormOutcome = 'submits' | 'blocked'

export const createMockLoanMarket = ({
  kind,
  loan,
  leverageZapV2,
  leverage,
  deleverage,
  parameters,
  userState,
  userHealth,
  userPrices,
  loanExists,
}: {
  kind: LoanKind
  /** The unleveraged loan methods: `market.loan` on lend markets, the market itself on mint markets */
  loan: object
  /** Used when the kind's leverage is a ZapV2 */
  leverageZapV2?: object
  /** V0 leverage and V1 deleverage, used when the kind's leverage is V0 */
  leverage?: object
  deleverage?: object
  parameters: MockStub
  userState: MockStub
  userHealth?: MockStub
  userPrices?: MockStub
  loanExists?: MockStub
}) => {
  const { id, controller, collateral } = oneMarketOfKind(kind)
  const leverageType = getLeverageType(kind)
  const zapV2 = { ...leverageZapV2, hasLeverage: () => leverageType === 'zapV2' || leverageType === 'zapV2Delegated' }
  const llamalend = { constants: { ALIASES: ALIASES_ETHEREUM } }
  const userPosition = {
    userState,
    ...(userHealth && { userHealth }),
    ...(userPrices && { userPrices }),
    ...(loanExists && { userLoanExists: loanExists, loanExists }),
  }
  seedMarketBalances(collateral.address)
  const isMint = getMarketType({ kind }) === MarketType.Mint
  const lendStats = createMockLendStats()
  const market = isMint
    ? createMockMintMarket({
        id,
        controller,
        address: oneAddress(), // the AMM
        // llamalend.js lists the borrowed coin first on every market
        coinAddresses: [CRVUSD_ADDRESS, collateral.address],
        coinDecimals: [18, collateral.decimals],
        collateral: collateral.address,
        collateralSymbol: collateral.symbol,
        collateralDecimals: collateral.decimals,
        llamalend,
        // legacy markets have no factory index; every Ethereum factory market is past the transient zap start id
        index: leverageType === 'v0' ? undefined : Number(ALIASES_ETHEREUM.leverage_mint_markets_transient_start_id),
        leverageZap: leverageType === 'v0' ? oneAddress() : zeroAddress,
        deleverageZap: leverageType === 'v0' ? oneAddress() : zeroAddress,
        ...(leverageType === 'v0' && {
          leverage: { maxLeverage: createStub(oneDecimal(1.5, 10, 2)), ...leverage },
          deleverage,
        }),
        leverageZapV2: zapV2,
        stats: { parameters },
        ...loan,
        ...userPosition,
      })
    : createMockLendMarket({
        id,
        version: getMarketVersion({ kind }),
        llamalend,
        collateral_token: collateral,
        borrowed_token: { symbol: 'crvUSD', address: CRVUSD_ADDRESS, decimals: 18 },
        coinDecimals: [18, collateral.decimals],
        coinAddresses: [CRVUSD_ADDRESS, collateral.address],
        addresses: { amm: oneAddress(), controller, vault: oneAddress(), gauge: oneAddress() },
        prices: {
          oraclePrice: createStub(oneDecimal(1, 1.2, 3)),
          oraclePriceBand: createStub(oneDecimal(10, 20, 30)),
          price: createStub(oneDecimal(1, 1.2, 3)),
        },
        wallet: { balances: createStub({ collateral: '100', borrowed: '10000', vaultShares: '0', gauge: '0' }) },
        stats: { ...lendStats, parameters },
        loan,
        leverageZapV2: zapV2,
        userPosition: { currentLeverage: createStub(oneDecimal(1.1, 6, 2)), ...userPosition },
        ...(loanExists && { loanExists }),
      })
  // the form starts from the market's default leverage slippage, which depends on its assets
  return {
    market,
    leverageSlippage: Number(getMarketLeverageSlippage(MOCK_CHAIN_ID, controller)),
    /** The stub the form reads the current rates from: lend markets have their own, mint markets read the parameters */
    rates: isMint ? parameters : (lendStats.rates as MockStub),
  }
}

export const leverageMetrics = () => ({
  totalCollateral: oneDecimal(1, 4, 3),
  userCollateral: oneDecimal(0.05, 1.2, 3),
  collateralFromUserBorrowed: oneDecimal(0.01, 0.5, 3),
  collateralFromDebt: oneDecimal(0.01, 0.5, 3),
  leverage: oneDecimal(1.1, 6, 2),
  avgPrice: oneDecimal(900, 2300, 2),
})

export const expectedBorrowedMetrics = () => ({
  totalBorrowed: oneDecimal(0.2, 20, 2),
  borrowedFromStateCollateral: oneDecimal(0.01, 0.5, 3),
  borrowedFromUserCollateral: oneDecimal(0.01, 0.5, 3),
  userBorrowed: oneDecimal(0.2, 20, 2),
  avgPrice: oneDecimal(900, 2300, 2),
})
