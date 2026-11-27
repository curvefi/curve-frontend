import { isLeverageAllowed } from '@/llamalend/llama.utils'
import { DEPRECATED_LLAMAS, MARKETS_ALERTS } from '@/llamalend/markets.constants'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { oneOf } from '@cy/support/generators'
import type { AppRoute } from '@cy/support/routes'
import { crvUsdPages, lendPages } from '@evm-ui/shared/routes'
import { MarketType } from '@evm-ui/types/market'
import { requireBlockchainId } from '@evm-ui/utils'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { Chain } from '@primitives/network.utils'
import { LOAN_KINDS, type LoanKind } from './kinds'

type TestToken = { address: Address; symbol: string; decimals: number }

type LoanAmounts = { collateral: Decimal; borrow: Decimal; borrowMore: Decimal; repay: Decimal }

export type TestMarket = {
  id: string // llamalend.js id
  chainId: LlamaChainId // Ethereum only for now
  kind: LoanKind
  controller: Address
  collateral: TestToken
  borrowed: TestToken
  /** Loan tests only run on markets with amounts, the others are used by page and supply tests */
  amounts?: LoanAmounts
  supplyGaugeAddress?: Address // lend only
}

const token = (symbol: string, address: Address, decimals = 18): TestToken => ({ address, symbol, decimals })

const crvUSD = token('crvUSD', '0xf939E0A03FB07F59A73314E73794Be0E57ac1b4E')
const sfrxETH = token('sfrxETH', '0xac3E018457B222d93114458476f3E3416Abbe38F')
const WBTC = token('WBTC', '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', 8)
const cbBTC = token('cbBTC', '0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf', 8)
const WETH = token('WETH', '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2')
const tBTC = token('tBTC', '0x18084fbA666a33d37592fA2633fD49a74DD93a88')
const sUSDe = token('sUSDe', '0x9D39A5DE30e57443BfF2A8307A4256c8797A3497')
const wstETH = token('wstETH', '0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0')
const XAUM = token('XAUM', '0x2103E845C5E135493Bb6c2A4f0B8651956eA8682')
const sfrxUSD = token('sfrxUSD', '0xcf62F905562626CfcDD2261162a51fd02Fc9c5b6')
const sDOLA = token('sDOLA', '0xb45ad160634c528Cc3D2926d9807104FA3157305')
const sUSDS = token('sUSDS', '0xa3931d71877C0E7a3148CB7Eb4463524FEc27fbD')
const fxSAVE = token('fxSAVE', '0x7743e50F534a7f9F1791DdE7dCD89F7783Eefc39')
const sreUSD = token('sreUSD', '0x557AB1e003951A73c12D16F0fEA8490E39C33C35')
const syrupUSDC = token('syrupUSDC', '0x80ac24aA929eaF5013f6436cdA2a7ba190f5Cc0b', 6)
const svZCHF = token('svZCHF', '0xE5F130253fF137f9917C0107659A4c5262abf6b0')
const reusdsfrx = token('reusdsfrx', '0xed785Af60bEd688baa8990cD5c4166221599A441')
const WOUSD = token('WOUSD', '0xD2af830E8CBdFed6CC11Bab697bB25496ed6FA62')
const wstGBP = token('wstGBP', '0x57C3571f10767E49C9d7b60feb6c67804783B7aE')

const chainId = Chain.Ethereum

const mint = (id: string, kind: LoanKind, controller: Address, collateral: TestToken, amounts?: LoanAmounts) =>
  ({ id, chainId, kind, controller, collateral, borrowed: crvUSD, amounts }) satisfies TestMarket

const lend = (
  id: string,
  kind: LoanKind,
  controller: Address,
  collateral: TestToken,
  supplyGaugeAddress: Address,
  amounts?: LoanAmounts,
) => ({ id, chainId, kind, controller, collateral, borrowed: crvUSD, supplyGaugeAddress, amounts }) satisfies TestMarket

/** Every real market the tests use. `market-catalog.rpc.cy.ts` checks each entry against the chain. */
export const TEST_MARKETS: readonly TestMarket[] = [
  mint('sfrxeth2', 'MintLegacy', '0xEC0820EfafC41D8943EE8dE495fC9Ba8495B15cf', sfrxETH, {
    collateral: '0.1',
    borrow: '10',
    borrowMore: '2',
    repay: '1',
  }),
  mint('wbtc', 'MintLegacy', '0x4e59541306910aD6dC1daC0AC9dFB29bD9F15c67', WBTC, {
    collateral: '1',
    borrow: '100',
    borrowMore: '10',
    repay: '30',
  }),
  mint('cbbtc', 'MintZap', '0xf8C786b1064889fFd3c8A08B48D5e0c159F4cBe3', cbBTC, {
    collateral: '1',
    borrow: '100',
    borrowMore: '10',
    repay: '30',
  }),

  lend(
    'one-way-market-1',
    'LendNoZap',
    '0xaade9230AA9161880E13a38C83400d3D1995267b',
    WETH,
    '0x1Cfabd1937e75E40Fa06B650CB0C8CD233D65C20',
  ),
  lend(
    'one-way-market-2',
    'LendNoZap',
    '0x413FD2511BAD510947a91f5c6c79EBD8138C29Fc',
    tBTC,
    '0x41eBf0bEC45642A675e8b7536A2cE9c078A814B4',
  ),

  lend(
    'one-way-market-9',
    'LendZap',
    '0xcaD85b7fe52B1939DCEebEe9bCf0b2a5Aa0cE617',
    WBTC,
    '0x7dCB252f7Ea2B8dA6fA59C79EdF63f793C8b63b6',
  ),
  lend(
    'one-way-market-11',
    'LendZap',
    '0xB536FEa3a01c95Dd09932440eC802A75410139D6',
    sUSDe,
    '0xAE1680Ef5EFc2486E73D8d5D0f8a8dB77DA5774E',
  ),
  lend(
    'one-way-market-12',
    'LendZap',
    '0x23F5a668A9590130940eF55964ead9787976f2CC',
    WETH,
    '0xF3F6D6d412a77b680ec3a5E35EbB11BbEC319739',
  ),
  lend(
    'one-way-market-13',
    'LendZap',
    '0x5756A035F276a8095A922931F224F4ed06149608',
    wstETH,
    '0x0621982CdA4fD4041964e91AF4080583C5F099e1',
  ),
  lend(
    'one-way-market-27',
    'LendZap',
    '0xB4544e705665e0856961a51F7E86Ccf633404b86',
    XAUM,
    '0x9Ef2253b60337cCCeC1674E3CDbbCBB44148cfDD',
  ),

  lend(
    'one-way-market-28',
    'LendZapDelegated',
    '0x3DE37c38739dFb83b7A902842bF5393040f7BF50',
    sfrxUSD,
    '0x9E7641A394859860210203e6D9cb82044712421C',
  ),
  // deprecated, with an alert that disables deposits
  lend(
    'one-way-market-30',
    'LendZapDelegated',
    '0xaD444663c6C92B497225c6cE65feE2E7F78BFb86',
    sDOLA,
    '0xA21043Df8d25DC876F38Bc5C7e54285F3e1a936b',
  ),
  lend(
    'one-way-market-32',
    'LendZapDelegated',
    '0x2dA313f6DCEE04BA46466E100c4656618E5d3dDd',
    sUSDS,
    '0x1a915D963EE65943387dd35F54F0296BE4f925e5',
  ),
  lend(
    'one-way-market-39',
    'LendZapDelegated',
    '0x8035b16053560b3C351b665b10f6C7dBDb6A1E05',
    fxSAVE,
    '0xFFf3e31fbAB60ea73ea4a11eA796877F73d77E0f',
  ),
  lend(
    'one-way-market-41',
    'LendZapDelegated',
    '0x4F79Fe450a2BAF833E8f50340BD230f5A3eCaFe9',
    sreUSD,
    '0x29E9975561fAD3A7988CA96361AB5c5317CB32Af',
    { collateral: '1', borrow: '0.8', borrowMore: '0.02', repay: '0.7' },
  ),

  lend(
    'one-way-market-v2-0',
    'LendV2',
    '0xC77d97cF01737EB7aCE46cAb7cd9F60eC51a40c0',
    sDOLA,
    '0x3A55AAb28B4516ceB565a6e0577285C84F53520a',
    { collateral: '1', borrow: '0.8', borrowMore: '0.02', repay: '0.7' },
  ),
  lend(
    'one-way-market-v2-1',
    'LendV2',
    '0x3cD4d86a2c65e57ce4b4121b67E2D2224BA41bbe',
    sfrxUSD,
    '0x6b3A14e237a70c7703A4ac4590c2c254065FB8dd',
  ),
  lend(
    'one-way-market-v2-2',
    'LendV2',
    '0x2fb54c8eae57767A9A509A395b9C4FA0702e2675',
    syrupUSDC,
    '0xbe0451815b546F705ef3f398B8179aE3AADDA14e',
  ),
  lend(
    'one-way-market-v2-3',
    'LendV2',
    '0xFd85e847cDd2549f213E276e4B57B0690169F043',
    svZCHF,
    '0x02385a45868ad548C00609701b35fC4488199DD9',
  ),
  lend(
    'one-way-market-v2-4',
    'LendV2',
    '0x4922995d8CbF9e1f368B2EE521bD2fa2F49eADb1',
    reusdsfrx,
    '0x36935206C00CF46f3cE60643034a025557aA5E8e',
  ),
  lend(
    'one-way-market-v2-5',
    'LendV2',
    '0x13808EEEE7421564bd88A6C1C0407867CF88289A',
    WOUSD,
    '0xc02799dC9395210558be873112C7d08355757265',
  ),
  lend(
    'one-way-market-v2-6',
    'LendV2',
    '0x70FBEbFc3E3d2C8eEFcc197747F711c675Bd2360',
    WOUSD,
    '0xEF861171cD2789FE2A4f3941be75a20cd4c4eC40',
  ),
  lend(
    'one-way-market-v2-7',
    'LendV2',
    '0x195c8aBf5253bf53ed4476997c7F7069566F2373',
    wstGBP,
    '0x7C76bba79bd81343d60b222263fEAf48f995B9ee',
  ),
]

export const getTestMarket = (id: string) => {
  const market = TEST_MARKETS.find(m => m.id === id)
  if (!market) throw new Error(`Market ${id} is not in TEST_MARKETS`)
  return market
}

export const getMarketType = ({ kind }: TestMarket) => LOAN_KINDS[kind].marketType

/** Shown in test titles, so a failure names the market */
export const getMarketLabel = (market: TestMarket) =>
  `${market.collateral.symbol}/${market.borrowed.symbol} (${market.id})`

export const getMarketPath = (market: TestMarket) => {
  const blockchainId = requireBlockchainId(market.chainId)
  return (
    getMarketType(market) === MarketType.Lend
      ? lendPages.market({ blockchainId, marketId: market.controller })
      : crvUsdPages.market({ blockchainId, collateralId: market.id })
  ) as AppRoute
}

export const getVaultPath = (market: TestMarket) =>
  lendPages.vault({ blockchainId: requireBlockchainId(market.chainId), marketId: market.controller }) as AppRoute

/** Deprecated markets and markets with an alert can't take new loans or deposits */
export const isActiveMarket = (market: TestMarket) => {
  const marketType = getMarketType(market)
  return (
    !DEPRECATED_LLAMAS[marketType][requireBlockchainId(market.chainId)]?.[market.controller] &&
    !MARKETS_ALERTS[marketType][market.chainId]?.[market.controller]
  )
}

/** The leverage toggle shows when the contracts support leverage and the market is on the allowlist */
export const hasLeverageOption = (market: TestMarket) =>
  LOAN_KINDS[market.kind].leverageType !== null && !!isLeverageAllowed(market.chainId, market.controller)

type LoanTestMarket = TestMarket & { amounts: LoanAmounts }

const isLoanTestMarket = (market: TestMarket): market is LoanTestMarket => !!market.amounts && isActiveMarket(market)

/** One random active market with loan amounts, seeded and replayable with TEST_SEED */
export const oneLoanTestMarket = (marketType: MarketType) =>
  oneOf(...TEST_MARKETS.filter(isLoanTestMarket).filter(market => getMarketType(market) === marketType))
