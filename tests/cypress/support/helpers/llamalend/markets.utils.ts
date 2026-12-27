import { isAddressEqual } from 'viem'
import { DEPRECATED_LLAMAS, MARKETS_ALERTS } from '@/llamalend/markets.constants'
import { oneOf } from '@cy/support/generators'
import type { AppRoute } from '@cy/support/routes'
import { crvUsdPages, lendPages } from '@evm-ui/shared/routes'
import { MarketType } from '@evm-ui/types/market'
import { CRVUSD_ADDRESS, requireBlockchainId } from '@evm-ui/utils'
import type { Address } from '@primitives/address.utils'
import { assert, notFalsy } from '@primitives/objects.utils'
import {
  getZapType,
  getAvailableLeverageSpec,
  getMarketType,
  getRunMarketType,
  isLoanKind,
  LOAN_KIND_NAMES,
  type LoanKind,
  MARKET_TYPES,
} from './kinds'
// eslint-disable-next-line no-restricted-imports -- only these getters read the catalog
import { TEST_MARKETS, type TestMarket } from './markets.constants'

export type LoanTestMarket = TestMarket & { loanAmounts: NonNullable<TestMarket['loanAmounts']> }

export type SupplyTestMarket = TestMarket & { supply: NonNullable<TestMarket['supply']> }

export const getTestMarket = (controller: Address) =>
  assert(
    TEST_MARKETS.find(market => isAddressEqual(market.controller, controller)),
    `Market ${controller} is not in TEST_MARKETS`,
  )

/** Shown in test titles, so a failure names the market */
export const getMarketTitle = (market: TestMarket) =>
  `${market.collateral.symbol}/${market.borrowed.symbol} (${market.controller})`

const MARKET_PATHS: Record<MarketType, (controller: Address, blockchainId: string) => string> = {
  [MarketType.Lend]: (controller, blockchainId) => lendPages.market({ blockchainId, marketId: controller }),
  [MarketType.Mint]: (controller, blockchainId) => crvUsdPages.market({ blockchainId, collateralId: controller }),
}

export const getMarketPath = (market: TestMarket) =>
  MARKET_PATHS[getMarketType(market)](market.controller, requireBlockchainId(market.chainId)) as AppRoute

export const getVaultPath = ({ chainId, controller }: TestMarket) =>
  lendPages.vault({ blockchainId: requireBlockchainId(chainId), marketId: controller }) as AppRoute

const isDeprecatedMarket = ({ kind, chainId, controller }: TestMarket) =>
  !!DEPRECATED_LLAMAS[getMarketType({ kind })][requireBlockchainId(chainId)]?.[controller]

const getMarketAlert = ({ kind, chainId, controller }: TestMarket) =>
  MARKETS_ALERTS[getMarketType({ kind })][chainId]?.[controller]

const isLoanTestMarket = (market: TestMarket): market is LoanTestMarket => !!market.loanAmounts

/**
 * Active lend markets with a supply gauge, lending crvUSD because the supply tests fund the wallet with it.
 * Gauge emissions and liquidity are checked on the fork.
 */
export const getSupplyTestMarkets = () =>
  TEST_MARKETS.filter(
    (market): market is SupplyTestMarket =>
      !!market.supply &&
      isAddressEqual(market.borrowed.address, CRVUSD_ADDRESS) &&
      !isDeprecatedMarket(market) &&
      !getMarketAlert(market)?.isDepositDisabled,
  )

const getActiveMarkets = <M extends TestMarket>(markets: readonly M[], kind: LoanKind) =>
  markets.filter(
    m =>
      m.kind === kind &&
      !isDeprecatedMarket(m) &&
      !getMarketAlert(m)?.isBorrowDisabled &&
      (!getZapType(kind) || !!getAvailableLeverageSpec(m)),
  )

/** The kinds a mocked test row runs on in this run: one random eligible kind of the run's market type among `kinds`, if any */
export const pickLoanKinds = (kinds: readonly LoanKind[]): LoanKind[] => {
  const runLoanKinds = kinds.filter(
    kind => getMarketType({ kind }) === getRunMarketType() && getActiveMarkets(TEST_MARKETS, kind).length,
  )
  return notFalsy(runLoanKinds.length && oneOf(...runLoanKinds))
}

const oneActiveMarket = <M extends TestMarket>(ofLoanKind: readonly M[], kind: LoanKind) => {
  assert(ofLoanKind.length, `No active ${kind} market in TEST_MARKETS`)
  return oneOf(...ofLoanKind)
}

export const oneMarketOfLoanKind = (kind: LoanKind) => oneActiveMarket(getActiveMarkets(TEST_MARKETS, kind), kind)

const getLoanTestMarkets = (kind: LoanKind) =>
  getActiveMarkets(
    // todo: sfrxeth2 temporarily excluded, there is a contract issue with the max debt calculation
    TEST_MARKETS.filter(isLoanTestMarket).filter(m => m.id !== 'sfrxeth2'),
    kind,
  )

/** The kinds a run on real markets covers: if not set, one seeded eligible kind per market type */
export const getRunLoanKinds = (): LoanKind[] => {
  const eligibleKinds = LOAN_KIND_NAMES.filter(kind => getLoanTestMarkets(kind).length)
  return process.env.TEST_LOAN_KINDS
    ? process.env.TEST_LOAN_KINDS.split(',')
        .map(kind => assert(isLoanKind(kind) && kind, `Unknown kind ${kind}`))
        .filter(kind => eligibleKinds.includes(kind))
    : MARKET_TYPES.flatMap(marketType => {
        const kinds = eligibleKinds.filter(kind => getMarketType({ kind }) === marketType)
        return notFalsy(kinds.length && oneOf(...kinds))
      })
}

/** A market of the kind with loan amounts, so a loan can be opened on a fork */
export const oneLoanTestMarket = (kind: LoanKind) => oneActiveMarket(getLoanTestMarkets(kind), kind)
