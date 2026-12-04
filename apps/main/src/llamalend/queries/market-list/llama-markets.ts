import { countBy } from 'lodash'
import { useCallback, useMemo } from 'react'
import { ethAddress, getAddress } from 'viem'
import { type CollateralYields, getEstimatedNetBorrowApr, toCollateralYields } from '@/llamalend/collateral-yields'
import { LEND_V1_DEPRECATION_DATE } from '@/llamalend/constants'
import {
  calculateLendMarketTvlUsd,
  calculateMarketSolvency,
  calculateMintMarketTvlUsd,
  createGetBadDebtMarket,
  getMarketLeverageConfig,
  isLeverageAllowed,
  lowSolvencyDeprecatedMessage,
} from '@/llamalend/llama.utils'
import { getScrvUsdStatisticsOptions } from '@/llamalend/queries/scrvusd-statistics.query'
import {
  getMarketCampaigns,
  getSupplyCampaigns,
  getSupplyApyMetrics,
  sumCampaignsApr,
  sumCampaignsApy,
  sumExtraIncentivesApy,
} from '@/llamalend/rates.utils'
import { type Chain } from '@curvefi/prices-api'
import { getLendingVaultsOptions, type LendingVault } from '@evm-ui/queries/lending-vaults.query'
import { crvUsdPages, lendPages } from '@evm-ui/shared/routes'
import { type ExtraIncentive, MarketType, MarketVersion, MarketRateType } from '@evm-ui/types/market'
import { requireChainId } from '@evm-ui/utils'
import type { Address, Token } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { assert } from '@primitives/objects.utils'
import type { QueriesResults } from '@tanstack/react-query'
import { getCampaignsExternalOptions } from '@ui/features/campaigns/campaigns-external.query'
import { getCampaignsMarketsMerklOptions } from '@ui/features/campaigns/campaigns-markets-merkl.query'
import { combineCampaigns } from '@ui/features/campaigns/campaigns.query'
import type { CampaignRewards } from '@ui/features/campaigns/types'
import { combineQueryState } from '@ui/features/queries/combine'
import { useQueries } from '@ui/features/queries/query-hooks'
import { DISABLED_Q, type Query } from '@ui/features/queries/util'
import { decimal, decimalDiv } from '@ui/lib/decimal'
import { aprToApy } from '@ui/lib/rates.utils'
import { DEPRECATED_LLAMAS } from '../../markets.constants'
import { getBadDebtLendMarketsOptions, getBadDebtMintMarketsOptions } from '../market/market-bad-debt.query'
import { getFavoriteMarketOptions } from './favorite-markets'
import { type LendingPosition } from './lending-vaults'
import { type UserHasPosition, type UserHasPositions, useUserLlamaPositions } from './llama-market-positions'
import { getMintMarketOptions, MintMarket } from './mint-markets'

type Assets = { borrowed: AssetDetails; collateral: AssetDetails }

export type AssetDetails = {
  symbol: string
  address: Address
  decimals: number
  blockchainId: Chain
  balance: number | null
  balanceUsd: number | null
  rebasingYield: number | null
  rebasingYieldApr: number | null
  lpCoins: Token[] | null
}

export type LlamaMarket = {
  blockchainId: Chain
  ammAddress: Address
  controllerAddress: Address
  vaultAddress: Address | null
  supplyGaugeAddress: Address | null
  borrowGaugeAddress: Address | null
  assets: Assets
  collateralYields: CollateralYields
  version: MarketVersion
  minBand?: number
  maxBand?: number
  maxLtv: number | null
  loans: number
  oraclePrice?: number
  ammPrice: number
  monetaryPolicyAddress?: Address
  oracleAddress?: Address
  parameters: {
    A: number | null
    // TODO: workaround, remove once the user stats endpoints return price_low and price_high
    basePrice: number
    loanDiscount: Decimal
    liquidationDiscount: Decimal
    adminFee: Decimal
  }
  utilizationPercent: number
  liquidity: number
  liquidityUsd: number
  tvl: number
  totalDebtUsd: number
  totalCollateralUsd: number
  solvencyPercent: number | null
  badDebtUsd: number | undefined
  debtCeiling: number | null // only for mint markets, null for lend markets
  rates: {
    lendApy: number | null // base lend APY %
    lendCrvAprUnboosted: number | null
    lendCrvAprBoosted: number | null
    lendTotalApyMinBoosted: number | null
    lendTotalApyMaxBoosted: number | null // supply rate + rebasing yield + total extra incentives + max boosted yield
    scrvUsdApy: number | null // mint markets only
    borrowApy: number // base borrow APY %
    borrowApr: number
    borrowTotalApr: number // borrow APR - collateral yields - borrow campaigns
    // extra lending incentives, like OP rewards (so non CRV)
    incentives: ExtraIncentive[]
  }
  lendingPosition?: LendingPosition
  type: MarketType
  url: string
  rewards: CampaignRewards[]
  isFavorite: boolean
  /** The theoretical max leverage from the Max LTV, 1 / (1 - Max LTV) */
  maxLegacyLeverage: number | null
  /** The highest equity leverage a user can open, collateral value ÷ equity */
  maxEquityLeverage: number | null
  deprecatedMessage: string | null
  userHasPositions: UserHasPosition | null // null means no positions in either market and makes easy to filter
  createdAt: number
  favoriteKey: Address // this differs per market type; for lend markets the vault address, for mint markets the amm address
}

export type LlamaMarketsResult = { markets: LlamaMarket[]; userHasPositions: UserHasPositions | null }

const toMarketVersion = (version: number): MarketVersion =>
  assert({ 1: MarketVersion.v1, 2: MarketVersion.v2 }[version], `Unsupported LlamaLend market version: ${version}`)

/** Converts API 1e18-scaled discount fractions to UI percent units (div by 1e18*100). */
const scaledFractionToPercent = (value: number): Decimal =>
  decimalDiv(assert(decimal(value), `Invalid scaled discount: ${value}`), '10000000000000000')

/** Max equity leverage needs the zap V2, so the V0 zap mint markets have none */
const getAllowedLeverage = (
  blockchainId: Chain,
  controllerAddress: Address,
  { leverage, maxEquityLeverage }: { leverage: number | null; maxEquityLeverage: number | null },
): Pick<LlamaMarket, 'maxLegacyLeverage' | 'maxEquityLeverage'> => {
  const chainId = requireChainId(blockchainId)
  return {
    maxLegacyLeverage: isLeverageAllowed(chainId, controllerAddress) ? leverage : null,
    maxEquityLeverage: getMarketLeverageConfig(chainId, controllerAddress) ? maxEquityLeverage : null,
  }
}

const convertLendingVault = (
  {
    controller,
    chain: blockchainId,
    totalAssets,
    totalAssetsUsd,
    totalDebt,
    totalDebtUsd,
    vault,
    gaugeAddress: supplyGaugeAddress,
    borrowGaugeAddress,
    llamma,
    collateralToken,
    borrowedToken,
    borrowedBalanceUsd,
    collateralBalanceUsd,
    borrowApr,
    apyLend: lendApy,
    aprLendCrv0Boost: lendCrvAprUnboosted,
    aprLendCrvMaxBoost: lendCrvAprBoosted,
    leverage,
    maxEquityLeverage,
    extraRewardApr,
    maxLtv,
    ammA,
    basePrice,
    loanDiscount,
    liquidationDiscount,
    minBand,
    maxBand,
    createdAt,
    version,
    nLoans,
    priceOracle,
    ammPrice,
    policy,
    oracle,
    adminFee,
    collateralAprCrv,
    collateralAprBase,
  }: LendingVault,
  favoriteMarkets: Set<Address>,
  campaigns: Record<string, CampaignRewards[]> = {},
  userBorrows: Set<Address> | undefined,
  lendingPosition: LendingPosition | undefined,
  badDebtUsd?: number,
): LlamaMarket => {
  const marketType = MarketType.Lend
  const borrowApy = aprToApy(borrowApr, 'llamalend.borrow')
  const hasBorrowed = userBorrows?.has(controller) ?? null
  const totalExtraRewardApy = sumExtraIncentivesApy(extraRewardApr.map(({ rate }) => rate))
  const rewards = getMarketCampaigns(campaigns, {
    marketType,
    controllerAddress: controller,
    vaultAddress: vault,
    ammAddress: llamma,
  })
  const borrowCampaignsApr = sumCampaignsApr(rewards.filter(r => r.action === 'borrow'))
  const supplyCampaignsApy = sumCampaignsApy(getSupplyCampaigns(rewards))
  const { totalMinBoost, totalMaxBoost } = getSupplyApyMetrics({
    supplyApy: lendApy,
    crvBoostApr: [lendCrvAprUnboosted, lendCrvAprBoosted],
    rebasingYieldApy: borrowedToken?.rebasingYield,
    extraIncentivesApy: totalExtraRewardApy,
    campaignsApy: supplyCampaignsApy,
  })
  const solvencyPercent = calculateMarketSolvency({ totalAssetsUsd, badDebtUsd })
  const collateralYields = toCollateralYields({
    rebasingApr: collateralToken.rebasingYieldApr,
    baseApr: collateralAprBase,
    crvApr: collateralAprCrv,
  })

  return {
    blockchainId,
    controllerAddress: controller,
    ammAddress: llamma,
    vaultAddress: vault,
    supplyGaugeAddress,
    borrowGaugeAddress,
    version: toMarketVersion(version),
    assets: {
      borrowed: { ...borrowedToken, blockchainId, balance: totalDebt, balanceUsd: totalDebtUsd },
      collateral: { ...collateralToken, blockchainId, balance: totalAssets, balanceUsd: totalAssetsUsd },
    },
    collateralYields,
    maxLtv,
    minBand,
    maxBand,
    loans: nLoans,
    oraclePrice: priceOracle,
    ammPrice,
    monetaryPolicyAddress: policy,
    oracleAddress: oracle,
    parameters: {
      A: ammA,
      basePrice,
      loanDiscount: scaledFractionToPercent(loanDiscount),
      liquidationDiscount: scaledFractionToPercent(liquidationDiscount),
      adminFee: scaledFractionToPercent(adminFee),
    },
    utilizationPercent: totalAssetsUsd && (100 * totalDebtUsd) / totalAssetsUsd,
    solvencyPercent,
    badDebtUsd,
    debtCeiling: null, // debt ceiling is not applicable for lend markets
    liquidity: Math.max(0, totalAssets - totalDebt),
    liquidityUsd: Math.max(0, totalAssetsUsd - totalDebtUsd),
    totalDebtUsd,
    totalCollateralUsd: collateralBalanceUsd + borrowedBalanceUsd,
    // TVL = collateral converted to borrow token + collateral + unborrowed supplied assets.
    tvl: calculateLendMarketTvlUsd({ borrowedBalanceUsd, collateralBalanceUsd, totalAssetsUsd, totalDebtUsd }),
    rates: {
      lendApy,
      lendCrvAprUnboosted,
      lendCrvAprBoosted,
      lendTotalApyMinBoosted: totalMinBoost,
      lendTotalApyMaxBoosted: totalMaxBoost,
      scrvUsdApy: null,
      borrowApy,
      borrowApr,
      borrowTotalApr: getEstimatedNetBorrowApr(borrowApr, collateralYields, borrowCampaignsApr),
      incentives: extraRewardApr
        ? extraRewardApr.map(({ address, symbol, rate }) => ({
            title: symbol,
            percentage: rate,
            address,
            blockchainId,
          }))
        : [],
    },
    lendingPosition,
    type: marketType,
    url: lendPages.market({ blockchainId, marketId: controller }),
    deprecatedMessage:
      DEPRECATED_LLAMAS[marketType][blockchainId]?.[controller]?.message ??
      lowSolvencyDeprecatedMessage(solvencyPercent),
    isFavorite: favoriteMarkets.has(vault),
    rewards,
    ...getAllowedLeverage(blockchainId, controller, { leverage, maxEquityLeverage }),
    userHasPositions:
      hasBorrowed || lendingPosition
        ? { [MarketRateType.Borrow]: !!hasBorrowed, [MarketRateType.Supply]: !!lendingPosition }
        : null,
    createdAt: new Date(createdAt).getTime(),
    favoriteKey: vault,
  }
}

/** We show WETH as ETH in the UI and market URL. Also change address so the symbol is correct */
const getCollateral = ({ address, symbol }: { address: Address; symbol: string }): [string, Address] =>
  symbol == 'WETH' ? ['ETH', ethAddress] : [symbol, address]

const convertMintMarket = (
  {
    address,
    collateralToken,
    collateralAmount,
    collateralAmountUsd,
    stablecoinToken,
    llamma,
    borrowApr,
    borrowed,
    borrowedUsd,
    borrowable,
    debtCeiling,
    loans,
    leverage,
    maxEquityLeverage,
    chain,
    maxLtv,
    monetaryPolicyAddress,
    oracle,
    priceOracle,
    ammPrice,
    ammA,
    basePrice,
    loanDiscount,
    liquidationDiscount,
    minBand,
    maxBand,
    createdAt,
  }: MintMarket,
  favoriteMarkets: Set<Address>,
  campaigns: Record<string, CampaignRewards[]> = {},
  userMintMarkets: Set<Address> | undefined,
  collateralIndex: number, // index in the list of markets with the same collateral token, used to create a unique name
  scrvUsdApy: number | null,
  badDebtUsd?: number,
): LlamaMarket => {
  const marketType = MarketType.Mint
  const borrowApy = aprToApy(borrowApr, 'llamalend.borrow')
  const hasBorrow = userMintMarkets?.has(address)
  const [collateralSymbol, collateralAddress] = getCollateral(collateralToken)
  const name = collateralIndex > 1 ? `${collateralSymbol}${collateralIndex}` : collateralSymbol
  const rewards = getMarketCampaigns(campaigns, {
    marketType,
    controllerAddress: address,
    vaultAddress: null,
    ammAddress: llamma,
  })
  const borrowCampaignsApr = sumCampaignsApr(rewards.filter(r => r.action === 'borrow'))
  const tvl = calculateMintMarketTvlUsd({ collateralAmountUsd })
  const collateralYields = toCollateralYields({
    rebasingApr: collateralToken.rebasingYieldApr,
    // the crvUSD markets API has no LP base or CRV APR: mint collateral has no borrow gauge
    baseApr: null,
    crvApr: null,
  })

  return {
    blockchainId: chain,
    controllerAddress: address,
    ammAddress: llamma,
    vaultAddress: null, // mint markets dont have these
    supplyGaugeAddress: null,
    borrowGaugeAddress: null,
    // todo: the market's version should come from the backend directly like for the lend markets (not supported yet)
    version: [collateralSymbol, stablecoinToken.symbol].some(symbol => symbol.toLowerCase().includes('llv2'))
      ? MarketVersion.v2
      : MarketVersion.v1,
    assets: {
      borrowed: {
        symbol: stablecoinToken.symbol,
        address: stablecoinToken.address,
        decimals: stablecoinToken.decimals,
        blockchainId: chain,
        balance: borrowed,
        balanceUsd: borrowedUsd,
        rebasingYield: stablecoinToken.rebasingYield,
        rebasingYieldApr: stablecoinToken.rebasingYieldApr,
        lpCoins: stablecoinToken.lpCoins,
      },
      collateral: {
        symbol: collateralSymbol,
        address: collateralAddress,
        decimals: collateralToken.decimals,
        blockchainId: chain,
        balance: collateralAmount,
        balanceUsd: collateralAmountUsd,
        rebasingYield: collateralToken.rebasingYield,
        rebasingYieldApr: collateralToken.rebasingYieldApr,
        lpCoins: collateralToken.lpCoins,
      },
    },
    collateralYields,
    maxLtv,
    minBand,
    maxBand,
    loans,
    oraclePrice: priceOracle,
    ammPrice,
    monetaryPolicyAddress,
    oracleAddress: oracle,
    parameters: {
      A: ammA ?? null,
      basePrice,
      loanDiscount: scaledFractionToPercent(loanDiscount),
      liquidationDiscount: scaledFractionToPercent(liquidationDiscount),
      adminFee: '0',
    },
    utilizationPercent: Math.min(100, (100 * borrowed) / debtCeiling), // debt ceiling may be lowered, so cap at 100%
    // solvency is only relevant for lending markets; if mint markets have bad debt that's a protocol problem, not a user problem
    solvencyPercent: null,
    badDebtUsd,
    debtCeiling,
    liquidity: borrowable,
    liquidityUsd: borrowable, // TODO: Use borrowableUsd instead of assuming crvUSD is worth $1.
    tvl,
    totalDebtUsd: borrowedUsd,
    totalCollateralUsd: tvl,
    rates: {
      lendApy: null,
      lendCrvAprBoosted: null,
      lendCrvAprUnboosted: null,
      lendTotalApyMinBoosted: null,
      lendTotalApyMaxBoosted: null,
      scrvUsdApy,
      borrowApy,
      borrowApr,
      borrowTotalApr: getEstimatedNetBorrowApr(borrowApr, collateralYields, borrowCampaignsApr),
      incentives: [],
    },
    type: marketType,
    deprecatedMessage: DEPRECATED_LLAMAS[marketType][chain]?.[address]?.message ?? null,
    url: crvUsdPages.market({ blockchainId: chain, collateralId: name }),
    isFavorite: favoriteMarkets.has(llamma),
    rewards,
    ...getAllowedLeverage(chain, address, { leverage, maxEquityLeverage }),
    userHasPositions: hasBorrow ? { [MarketRateType.Borrow]: hasBorrow, [MarketRateType.Supply]: false } : null,
    createdAt: new Date(createdAt).getTime(),
    favoriteKey: llamma,
  }
}

/**
 * Creates a function that counts the number of markets for each collateral token.
 * Numbers are added to the first items (e.g., first ETH gets 3, second gets 2, last gets 1).
 * @returns A function that takes a MintMarket and returns the count of markets for the collateral token.
 */
function createCountMarket(data: MintMarket[] | undefined = []) {
  const getName = ({ collateralToken }: MintMarket) => getCollateral(collateralToken)[0]
  const marketCountByCollateral = countBy(data, getName)
  return (m: MintMarket) => marketCountByCollateral[getName(m)]--
}

type LlamaMarketsQueries = [
  ReturnType<typeof getLendingVaultsOptions>,
  ReturnType<typeof getMintMarketOptions>,
  ReturnType<typeof getBadDebtLendMarketsOptions>,
  ReturnType<typeof getBadDebtMintMarketsOptions>,
  ReturnType<typeof getCampaignsExternalOptions>,
  ReturnType<typeof getCampaignsMarketsMerklOptions>,
  ReturnType<typeof getFavoriteMarketOptions>,
  ReturnType<typeof getScrvUsdStatisticsOptions>,
]

export type LlamaMarketParams = { userAddress: Address | undefined; enableDeprecatedMarkets: boolean }

/**
 * Query hook combining all lend and mint markets of all chains into a single list, converting them to a common format.
 * It also fetches the user's favorite markets and user's positions list (without the details).
 */
export const useLlamaMarkets = ({ userAddress, enableDeprecatedMarkets }: LlamaMarketParams, enabled = true) => {
  const userPositions = useUserLlamaPositions({ userAddress }, enabled)
  return useQueries({
    queries: useMemo<LlamaMarketsQueries>(
      () => [
        getLendingVaultsOptions({}, enabled),
        getMintMarketOptions({}, enabled),
        getBadDebtLendMarketsOptions(enabled),
        getBadDebtMintMarketsOptions(enabled),
        getCampaignsExternalOptions(getAddress, enabled),
        getCampaignsMarketsMerklOptions(getAddress, enabled),
        getFavoriteMarketOptions({}, enabled),
        getScrvUsdStatisticsOptions({}, enabled),
      ],
      [enabled],
    ),
    combine: useCallback(
      (results: QueriesResults<LlamaMarketsQueries>): Query<LlamaMarketsResult> => {
        if (!enabled) return DISABLED_Q // used in the header, only run when llamalend is selected
        const [
          lendingVaults,
          mintMarkets,
          badDebtLendMarkets,
          badDebtMintMarkets,
          externalCampaigns,
          merklCampaigns,
          favoriteMarkets,
          scrvUsdStatistics,
        ] = results
        const favoriteMarketsSet = new Set(favoriteMarkets.data)
        const { userBorrows, userMints, userSuppliesByChain, userHasPositions = null } = userPositions.data ?? {}
        const countMarket = createCountMarket(mintMarkets.data)
        const campaigns = combineCampaigns([externalCampaigns.data, merklCampaigns.data])
        const getLendMarketBadDebt = createGetBadDebtMarket(badDebtLendMarkets.data)
        const getMintMarketBadDebt = createGetBadDebtMarket(badDebtMintMarkets.data)

        const marketsReady = [lendingVaults, mintMarkets].every(q => q.data ?? q.error)

        const data: LlamaMarketsResult | undefined = marketsReady
          ? {
              userHasPositions,
              markets: [
                ...(lendingVaults.data ?? [])
                  .filter(({ createdAt, version }) => version != 1 || createdAt <= LEND_V1_DEPRECATION_DATE.getTime())
                  .map(vault =>
                    convertLendingVault(
                      vault,
                      favoriteMarketsSet,
                      campaigns,
                      userBorrows?.[vault.chain],
                      userSuppliesByChain?.[vault.chain]?.[vault.vault],
                      getLendMarketBadDebt(vault.chain, vault.controller),
                    ),
                  ),
                ...(mintMarkets.data ?? []).map(market =>
                  convertMintMarket(
                    market,
                    favoriteMarketsSet,
                    campaigns,
                    userMints?.[market.chain],
                    countMarket(market),
                    scrvUsdStatistics.data?.apyProjected ?? null,
                    getMintMarketBadDebt(market.chain, market.address),
                  ),
                ),
              ].filter(
                ({ deprecatedMessage, userHasPositions }) =>
                  !deprecatedMessage || enableDeprecatedMarkets || userHasPositions,
              ),
            }
          : undefined
        return { data, ...combineQueryState(userPositions, ...results) }
      },
      [enabled, enableDeprecatedMarkets, userPositions],
    ),
  })
}
