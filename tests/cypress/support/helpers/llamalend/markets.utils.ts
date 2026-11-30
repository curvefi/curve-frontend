import { isAddressEqual } from 'viem'
import { DEPRECATED_LLAMAS, MARKETS_ALERTS } from '@/llamalend/markets.constants'
import { oneOf } from '@cy/support/generators'
import type { AppRoute } from '@cy/support/routes'
import { crvUsdPages, lendPages } from '@evm-ui/shared/routes'
import { MarketType } from '@evm-ui/types/market'
import { CRVUSD_ADDRESS, requireBlockchainId } from '@evm-ui/utils'
import type { Address } from '@primitives/address.utils'
import { assert } from '@primitives/objects.utils'
import { LOAN_KINDS } from './kinds'
// eslint-disable-next-line no-restricted-imports -- only these getters read the catalog
import { TEST_MARKETS, type LoanAmounts, type SupplyAmounts, type TestMarket } from './markets.constants'

export type LoanTestMarket = TestMarket & { loanAmounts: LoanAmounts }

export type SupplyTestMarket = TestMarket & { supplyGaugeAddress: Address; supplyAmounts: SupplyAmounts }

export const getTestMarket = (id: string) =>
  assert(
    TEST_MARKETS.find(market => market.id === id),
    `Market ${id} is not in TEST_MARKETS`,
  )

export const getMarketType = ({ kind }: TestMarket) => LOAN_KINDS[kind].marketType

/** Shown in test titles, so a failure names the market */
export const getMarketTitle = (market: TestMarket) =>
  `${market.collateral.symbol}/${market.borrowed.symbol} (${market.id})`

const MARKET_PATHS: Record<MarketType, (market: TestMarket, blockchainId: string) => string> = {
  [MarketType.Lend]: ({ controller }, blockchainId) => lendPages.market({ blockchainId, marketId: controller }),
  [MarketType.Mint]: ({ id }, blockchainId) => crvUsdPages.market({ blockchainId, collateralId: id }),
}

export const getMarketPath = (market: TestMarket) =>
  MARKET_PATHS[getMarketType(market)](market, requireBlockchainId(market.chainId)) as AppRoute

/** Deprecated markets and markets with an alert can't take new loans or deposits */
const isActiveMarket = (market: TestMarket) => {
  const marketType = getMarketType(market)
  return (
    !DEPRECATED_LLAMAS[marketType][requireBlockchainId(market.chainId)]?.[market.controller] &&
    !MARKETS_ALERTS[marketType][market.chainId]?.[market.controller]
  )
}

const isLoanTestMarket = (market: TestMarket): market is LoanTestMarket =>
  !!market.loanAmounts && isActiveMarket(market)

/** One random active market with loan amounts, seeded and replayable with TEST_SEED */
export const oneLoanTestMarket = (marketType: MarketType) =>
  oneOf(...TEST_MARKETS.filter(isLoanTestMarket).filter(market => getMarketType(market) === marketType))

// the supply tests fund the wallet with crvUSD
const isSupplyTestMarket = (market: TestMarket): market is SupplyTestMarket =>
  getMarketType(market) === MarketType.Lend &&
  isAddressEqual(market.borrowed.address, CRVUSD_ADDRESS) &&
  !!market.supplyGaugeAddress &&
  !!market.supplyAmounts &&
  isActiveMarket(market)

/** Active crvUSD lend markets with a supply gauge. Gauge emissions and liquidity are checked on the fork. */
export const getSupplyTestMarkets = () => TEST_MARKETS.filter(isSupplyTestMarket)
