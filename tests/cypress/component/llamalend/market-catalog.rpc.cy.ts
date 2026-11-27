import {
  hasLegacyMintLeverage,
  hasResetPosition,
  hasZapDelegation,
  hasZapV2,
  isLendMarket,
} from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { createLlamalend } from '@curvefi/llamalend-api'
import { LOAN_KINDS, type LeverageType } from '@cy/support/helpers/llamalend/kinds'
import { getMarketLabel, TEST_MARKETS, type TestMarket } from '@cy/support/helpers/llamalend/markets'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { defaultGetRpcUrls } from '@evm-ui/features/connect-wallet/lib/wagmi/transports'
import { MarketType, MarketVersion } from '@evm-ui/types/market'

type LlamaApi = ReturnType<typeof createLlamalend>

const getLeverageType = (market: MarketTemplate): LeverageType =>
  hasLegacyMintLeverage(market)
    ? 'v0'
    : hasZapV2(market)
      ? hasZapDelegation(market)
        ? 'zapV2Delegated'
        : 'zapV2'
      : null

const lower = (address: string | undefined) => address?.toLowerCase()
const token = (address: string, decimals: number) => ({ address: lower(address), decimals })

/** The on-chain facts a catalog entry claims, from llamalend.js */
const readMarket = (api: LlamaApi, { id }: TestMarket) => {
  const market = id.startsWith('one-way') ? api.getLendMarket(id) : api.getMintMarket(id)
  const leverageType = getLeverageType(market)
  return isLendMarket(market)
    ? {
        marketType: MarketType.Lend,
        version: hasResetPosition(market) ? MarketVersion.v2 : MarketVersion.v1,
        leverageType,
        controller: lower(market.addresses.controller),
        collateral: token(market.collateral_token.address, market.collateral_token.decimals),
        borrowed: token(market.borrowed_token.address, market.borrowed_token.decimals),
        supplyGaugeAddress: lower(market.addresses.gauge),
      }
    : {
        marketType: MarketType.Mint,
        version: MarketVersion.v1, // mint markets have no version yet
        leverageType,
        controller: lower(market.controller),
        collateral: token(market.collateral, market.collateralDecimals),
        borrowed: token(market.coinAddresses[0], market.coinDecimals[0]),
        supplyGaugeAddress: undefined,
      }
}

/** The same facts from the catalog entry */
const expectMarket = ({ kind, controller, collateral, borrowed, supplyGaugeAddress }: TestMarket) => ({
  ...LOAN_KINDS[kind],
  controller: lower(controller),
  collateral: token(collateral.address, collateral.decimals),
  borrowed: token(borrowed.address, borrowed.decimals),
  supplyGaugeAddress: lower(supplyGaugeAddress),
})

const initLlamalend = async (chainId: number) => {
  const api = createLlamalend()
  await api.init('JsonRpc', { url: defaultGetRpcUrls(chainId)[0] }, { chainId })
  await Promise.all([
    api.lendMarkets.fetchMarkets({ useApi: false, version: 'v1' }),
    api.lendMarkets.fetchMarkets({ useApi: false, version: 'v2' }),
    api.mintMarkets.fetchMintMarkets({ useApi: false }),
  ])
  return api
}

describe('Market catalog', () => {
  const apis = new Map<number, LlamaApi>()

  before(() =>
    cy.then(TIMEOUTS['llamalend.marketMetadata'], async () => {
      for (const chainId of new Set(TEST_MARKETS.map(m => m.chainId))) apis.set(chainId, await initLlamalend(chainId))
    }),
  )

  TEST_MARKETS.forEach(market =>
    it(`${getMarketLabel(market)} is a ${market.kind} market`, () => {
      expect(readMarket(apis.get(market.chainId)!, market)).to.deep.equal(expectMarket(market))
    }),
  )
})
