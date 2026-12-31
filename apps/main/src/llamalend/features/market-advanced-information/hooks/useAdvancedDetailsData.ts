import { useSolvencyMarket } from '@/llamalend/hooks/useSolvencyMarket'
import { getControllerAddress, getTokensQuery } from '@/llamalend/llama.utils'
import { MarketTemplate } from '@/llamalend/llamalend.types'
import { useMarketCapAndAvailable } from '@/llamalend/queries/market/market-cap-and-available.query'
import { useMaxLeverage } from '@/llamalend/queries/market/market-max-equity-leverage.query'
import { useMarketOverview } from '@/llamalend/queries/market/market-overview.query'
import { useMarketSnapshots } from '@/llamalend/queries/market/market-snapshots.query'
import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { getReturnOnEquity } from '@/llamalend/rates.utils'
import type { MarketParams } from '@evm-ui/queries/query-types'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { MarketType } from '@evm-ui/types/market'
import { requireBlockchainId } from '@evm-ui/utils/network'
import { maybe, maybes } from '@primitives/objects.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { fallbackQ, mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { decimal } from '@ui/lib/decimal'

const maxReturnOnEquity = (leverage: number | null, collateralApy: number | null, borrowApy: number | null) => ({
  value: getReturnOnEquity(leverage, collateralApy, borrowApy),
  leverage,
  collateralApy,
  borrowApy,
})

export const useAdvancedDetailsData = ({
  chainId,
  marketQuery,
  marketId,
  marketType,
  apiMarket,
}: MarketParams & {
  marketQuery: QueryProp<MarketTemplate | null>
  marketType: MarketType
  apiMarket: QueryProp<LlamaMarket | null>
}) => {
  const tokens = getTokensQuery(marketQuery, apiMarket)
  const { borrowToken } = tokens.data ?? {}
  const blockchainId = maybe(chainId, chainId => requireBlockchainId(chainId))
  const controllerAddress = getControllerAddress(marketQuery.data, apiMarket.data)
  const isControllerLoading = !controllerAddress && (marketQuery.isLoading || apiMarket.isLoading)
  const marketOverviewQuery = useMarketOverview({ blockchainId, controllerAddress, marketType })
  const marketOverview = q({ ...marketOverviewQuery, isLoading: marketOverviewQuery.isLoading || isControllerLoading })

  const { onChain: maxLeverage, api: apiMaxLeverage } = useMaxLeverage({ chainId, marketId, marketQuery, apiMarket })
  const snapshots = useMarketSnapshots({ blockchainId, controllerAddress, marketType })
  const capAndAvailable = useMarketCapAndAvailable({ chainId, marketId })
  const borrowedUsdRate = useTokenUsdRate({ chainId, tokenAddress: mapQuery(tokens, t => t.borrowToken.address) })
  const solvency = useSolvencyMarket({ blockchainId, controllerAddress, marketType })

  return {
    marketType,
    maxLeverage: fallbackQ(
      mapQuery(maxLeverage, leverage => maybe(leverage, value => ({ value }))),
      mapQuery(apiMaxLeverage, leverage => maybe(leverage, value => ({ value }))),
    ),
    maxReturnOnEquity: fallbackQ(
      combineQueries([maxLeverage, snapshots], (leverage, snapshots) =>
        maybes([leverage, snapshots.at(-1)], (leverage, { borrowApy, collateralToken }) =>
          maxReturnOnEquity(+leverage, collateralToken.rebasingYield, borrowApy),
        ),
      ),
      combineQueries([apiMaxLeverage, apiMarket], (leverage, market) =>
        maybe(market, ({ assets, rates }) =>
          maxReturnOnEquity(leverage, assets.collateral.rebasingYield, rates.borrowApy),
        ),
      ),
    ),
    availableLiquidity: fallbackQ(
      mapQuery(capAndAvailable, ({ available, totalAssets, borrowCap }) => ({
        available,
        totalAssets,
        borrowCap,
        borrowSymbol: borrowToken?.symbol,
      })),
      mapQuery(apiMarket, market =>
        maybe(market, ({ debtCeiling, liquidity }) => ({
          available: decimal(liquidity),
          totalAssets: maybe(debtCeiling, decimal),
          borrowCap: maybe(debtCeiling, decimal),
          borrowSymbol: borrowToken?.symbol,
        })),
      ),
    ),
    borrowCap: mapQuery(capAndAvailable, ({ borrowCap }) => borrowCap),
    totalBorrowers: mapQuery(marketOverview, ({ totalBorrowers }) => totalBorrowers),
    borrowedUsdRate: q(borrowedUsdRate),
    deployedDays: mapQuery(marketOverview, ({ deployedDays }) => deployedDays),
    ...(marketType === MarketType.Lend && {
      solvency: mapQuery(
        q({ ...solvency, isLoading: solvency.isLoading || isControllerLoading }),
        ({ solvencyPercent, badDebtUsd }) => ({ value: solvencyPercent, badDebtUsd }),
      ),
    }),
  }
}
