import { ReactNode } from 'react'
import { zeroAddress } from 'viem'
import { useConnection } from 'wagmi'
import { USER_NET_SUPPLY_RATE_TITLE } from '@/llamalend/constants'
import { useMarketContext } from '@/llamalend/features/market-context'
import { useMarketCampaigns } from '@/llamalend/features/market-list/hooks/useMarketCampaigns'
import { getTokens, isLendMarket, tokenMetric } from '@/llamalend/llama.utils'
import { useMarketRates } from '@/llamalend/queries/market/market-rates.query'
import { useMarketVaultOnChainRewards } from '@/llamalend/queries/market/market-vault-on-chain-rewards.query'
import { useUserBalances } from '@/llamalend/queries/user/user-balances.query'
import { useUserSupplyBoost } from '@/llamalend/queries/user/user-supply-boost.query'
import {
  formatSupplyExtraIncentives,
  getLatestSnapshotValue,
  getMarketCampaigns,
  getSupplyApyAverageMetrics,
  getSupplyApyMetrics,
  getSupplyCampaigns,
  sumCampaignsApy,
  sumOnChainExtraIncentivesApy,
  toNumberOrNull,
} from '@/llamalend/rates.utils'
import { AmountSuppliedTooltipContent } from '@/llamalend/tooltips/AmountSuppliedTooltipContent'
import { BoostTooltipContent } from '@/llamalend/tooltips/BoostTooltipContent'
import { MarketSupplyRateTooltipContent } from '@/llamalend/tooltips/MarketSupplyRateTooltipContent'
import { VaultSharesTooltipContent } from '@/llamalend/tooltips/VaultSharesTooltipContent'
import { LlamaChainId } from '@evm-ui/features/connect-wallet/lib/types'
import { useLendingSnapshots } from '@evm-ui/queries/lending-snapshots.query'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { MarketType } from '@evm-ui/types/market'
import { AVERAGE_CATEGORIES, type AverageCategory } from '@evm-ui/utils'
import { Grid } from '@mui/material'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { assert } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { decimalMultiply, decimalSum } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { formatCappedRateValue, aprToApy } from '@ui/lib/rates.utils'

const { Padding, Spacing } = SizesAndSpaces

export type SupplyAsset = {
  symbol: string
  address: Address
  usdRate: number
  depositedAmount: Decimal
  depositedUsdValue: Decimal
}

const RATE_CATEGORY: AverageCategory = 'llamalend.market.rate'
const METRIC_CATEGORY = 'llamalend.positionSupplyDetails'

const MetricGrid = ({ children }: { children: ReactNode }) => <Grid size={{ mobile: 12, tablet: 3 }}>{children}</Grid>

export const SupplyPositionDetails = () => {
  const { chainId, blockchainId, market: contextMarket, controllerAddress } = useMarketContext<LlamaChainId>()
  const { address: userAddress } = useConnection()
  const market = assert(
    isLendMarket(contextMarket) ? contextMarket : undefined,
    'SupplyPositionDetails requires a lend market',
  )

  const params = { chainId, marketId: market.id, userAddress }
  const { window: rateWindow } = AVERAGE_CATEGORIES[RATE_CATEGORY]
  const { data: marketCampaigns } = useMarketCampaigns({ blockchainId })
  const campaigns = getSupplyCampaigns(
    getMarketCampaigns(marketCampaigns, {
      marketType: MarketType.Lend,
      controllerAddress,
      vaultAddress: market.addresses.vault as Address,
      ammAddress: market.addresses.amm as Address,
    }),
  )
  const noGauge = market.addresses.gauge === zeroAddress

  const userSupplyBoost = useUserSupplyBoost(params)
  const onChainRewards = useMarketVaultOnChainRewards(params)
  const snapshots = mapQuery(
    useLendingSnapshots({ blockchainId, contractAddress: controllerAddress, limit: rateWindow }),
    snapshots => ({
      rebasingYield: getLatestSnapshotValue(snapshots, snapshot => snapshot.borrowedToken.rebasingYield),
      supplyAverageMetrics: getSupplyApyAverageMetrics({ snapshots, daysBack: rateWindow }),
    }),
  )

  const supplyMetrics = combineQueries(
    [snapshots, useMarketRates(params), onChainRewards, userSupplyBoost],
    ({ rebasingYield }, marketRatesData, { crvRates, rewardsApr }, userSupplyBoost) =>
      getSupplyApyMetrics({
        supplyApy: toNumberOrNull(marketRatesData?.lendApy),
        rebasingYieldApy: rebasingYield,
        crvBoostApr: crvRates,
        extraIncentivesApy: sumOnChainExtraIncentivesApy(rewardsApr),
        campaignsApy: sumCampaignsApy(campaigns),
        userSupplyBoost,
      }),
  )

  const { borrowToken } = getTokens(market)
  const balances = useUserBalances(params)
  const supplyAsset = combineQueries(
    [useTokenUsdRate({ chainId, tokenAddress: borrowToken.address }), balances],
    (usdRate, { vaultSharesConverted, gaugeConverted }): SupplyAsset => {
      const depositedAmount = decimalSum(vaultSharesConverted, gaugeConverted)
      return {
        symbol: borrowToken.symbol,
        address: borrowToken.address,
        usdRate,
        depositedAmount,
        depositedUsdValue: decimalMultiply(depositedAmount, usdRate),
      }
    },
  )

  const extraIncentives = combineQueries(
    [supplyMetrics, userSupplyBoost, onChainRewards],
    ({ userBoostApy }, userBoost, { rewardsApr }) =>
      formatSupplyExtraIncentives({
        incentives: rewardsApr.map(r => ({
          title: r.symbol,
          percentage: aprToApy(r.apy, 'llamalend.rewards'),
          blockchainId,
          address: r.tokenAddress,
        })),
        userRate: userBoostApy,
        userBoost,
      }),
  )

  return (
    <Grid
      container
      spacing={Spacing.md}
      sx={{ padding: Padding.Card.sm, backgroundColor: t => t.design.Layer[1].Fill }}
    >
      <MetricGrid>
        <Metric
          category={METRIC_CATEGORY}
          label={USER_NET_SUPPLY_RATE_TITLE}
          value={mapQuery(supplyMetrics, ({ totalUserBoost }) => totalUserBoost)}
          valueOptions={{
            unit: 'percentage',
            abbreviate: false,
            formatter: formatCappedRateValue,
            ...(noGauge && { fallback: `No Gauge` }),
          }}
          notional={mapQuery(userSupplyBoost, data => t`your boost ${formatNumber(data, 'multiplier')}`)}
          valueTooltip={{
            title: USER_NET_SUPPLY_RATE_TITLE,
            body: (
              <MarketSupplyRateTooltipContent
                supplyApy={supplyMetrics.data?.supplyApy}
                averageSupplyApy={snapshots.data?.supplyAverageMetrics.averageLendApy}
                periodLabel={AVERAGE_CATEGORIES[RATE_CATEGORY].period}
                extraRewards={campaigns}
                extraIncentives={extraIncentives.data ?? []}
                totalApy={supplyMetrics.data?.totalUserBoost}
                totalAverageApy={snapshots.data?.supplyAverageMetrics.totalAverageUserBoost}
                boost={{
                  type: 'user',
                  apy: supplyMetrics.data?.userBoostApy,
                  totalApy: supplyMetrics.data?.totalUserBoost,
                  totalAverageApy: snapshots.data?.supplyAverageMetrics.totalAverageUserBoost,
                }}
                rebasingYieldApy={snapshots.data?.rebasingYield}
                rebasingSymbol={supplyAsset.data?.symbol}
                isLoading={extraIncentives.isLoading} // todo: implement Query<> states in tooltip
              />
            ),
            placement: 'top',
            arrow: false,
            clickable: true,
          }}
        />
      </MetricGrid>
      <MetricGrid>
        <Metric
          category={METRIC_CATEGORY}
          label={t`Amount supplied`}
          {...tokenMetric({
            value: mapQuery(supplyAsset, ({ depositedAmount }) => depositedAmount),
            symbol: market.borrowed_token.symbol,
            usdRate: mapQuery(supplyAsset, ({ usdRate }) => usdRate),
          })}
          valueTooltip={{
            title: t`Amount Supplied`,
            body: <AmountSuppliedTooltipContent balances={q(balances)} supplyAsset={supplyAsset} />,
            placement: 'top',
            arrow: false,
            clickable: true,
          }}
        />
      </MetricGrid>
      <MetricGrid>
        <Metric
          category={METRIC_CATEGORY}
          label={t`Vault shares`}
          value={mapQuery(balances, ({ totalShares }) => totalShares)}
          valueOptions={{}}
          notional={mapQuery(balances, ({ stakedPercentage = '0' }) => ({
            value: stakedPercentage,
            unit: { symbol: t`% staked`, position: 'suffix' as const },
          }))}
          valueTooltip={{
            title: t`Vault Shares`,
            body: <VaultSharesTooltipContent />,
            placement: 'top',
            arrow: false,
            clickable: true,
          }}
        />
      </MetricGrid>
      <MetricGrid>
        <Metric
          category={METRIC_CATEGORY}
          label={t`veCRV Boost`}
          value={q(userSupplyBoost)}
          valueOptions={{ unit: 'multiplier', ...(noGauge && { fallback: `No Gauge` }) }}
          valueTooltip={{
            title: t`veCRV Boost`,
            body: <BoostTooltipContent />,
            placement: 'top',
            arrow: false,
            clickable: true,
          }}
        />
      </MetricGrid>
    </Grid>
  )
}
