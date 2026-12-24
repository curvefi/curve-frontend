import { PoolCampaigns } from '@/stellar/features/campaigns/PoolCampaigns'
import { formatCampaignAddress, usePoolCampaigns } from '@/stellar/features/campaigns/usePoolCampaigns'
import { asAddress, stellarAddressDisplay } from '@/stellar/features/connect-wallet/address'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import { PoolComposition } from '@/stellar/features/pool-information/components/PoolComposition'
import { usePoolComposition } from '@/stellar/features/pool-information/hooks/usePoolComposition'
import { getMetrics } from '@/stellar/features/pool-information/metrics'
import { getStellarYieldBreakdown } from '@/stellar/features/pool-information/yield-breakdown'
import { AdvancedWithdrawTab } from '@/stellar/features/withdraw/AdvancedWithdrawTab'
import { STELLAR_NETWORKS } from '@/stellar/lib/networks'
import { usePoolConfig } from '@/stellar/queries/pool/pool-config.query'
import { usePoolIsSeed } from '@/stellar/queries/pool/pool-supply.query'
import { PoolQuery } from '@/stellar/queries/query-types'
import { useTokenName } from '@/stellar/queries/token/token-name.query'
import { getPricesApiBlockchainId } from '@curvefi/prices-api'
import Alert from '@mui/material/Alert'
import Stack from '@mui/material/Stack'
import { maybe } from '@primitives/objects.utils'
import type { RouterState } from '@ui/components/RouterLink'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { CampaignRewardsBanner } from '@ui/features/campaigns/CampaignRewardsBanner'
import { useCampaignsByAddress } from '@ui/features/campaigns/campaigns.query'
import { FormError } from '@ui/features/forms/FormError'
import { type FormTab, FormTabs } from '@ui/features/forms/tabs/FormTabs'
import { DetailPageLayout } from '@ui/features/layout/DetailPageLayout/DetailPageLayout'
import { PageState } from '@ui/features/layout/PageState'
import { NetRateTooltipContent } from '@ui/features/pool-list/cells/NetRateTooltipContent'
import { PoolHistoricalBaseRateChart } from '@ui/features/pools/historical-base-rate/PoolHistoricalBaseRateChart'
import { usePoolActivity } from '@ui/features/pools/pool-activity/hooks/usePoolActivity'
import { PoolActivity } from '@ui/features/pools/pool-activity/PoolActivity'
import { ChartTab } from '@ui/features/pools/pool-ohlc/ChartTab'
import { useOhlcChart } from '@ui/features/pools/pool-ohlc/hooks/useOhlcChart'
import { PoolDetailsHeader } from '@ui/features/pools/PoolDetailsHeader'
import { PoolHeaderMetrics } from '@ui/features/pools/PoolHeaderMetrics'
import { PoolInformation } from '@ui/features/pools/PoolInformation'
import { Metrics } from '@ui/features/pools/PoolInformationMetrics'
import { usePoolPricesApi } from '@ui/features/pools/queries/pool-prices-api.query'
import { UserPosition } from '@ui/features/pools/UserPosition'
import { combineQueries } from '@ui/features/queries/combine'
import { fallbackQ, mapQuery, q } from '@ui/features/queries/util'
import { useLocation, useParams } from '@ui/hooks/router'
import { amount } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { stackedCardHeadersSx } from '@ui/lib/mui'
import { StellarPages } from '../../routes/routes'
import { DepositTab } from '../deposit/DepositTab'
import { SwapTab } from '../swap/SwapTab'
import { OneCoinWithdrawTab } from '../withdraw/OneCoinWithdrawTab'
import { PoolAdvancedDetails } from './PoolAdvancedDetails'
import { useIsRegisteredPool } from './useIsRegisteredPool'
import { useLiquidityDetails } from './useLiquidityDetails'
import { useLitePool } from './useLitePool'
import { usePoolTokens } from './usePoolTokens'

const menu = [
  {
    value: 'seed-pool',
    label: t`Seed pool`,
    visible: ({ isSeed }) => isSeed === true,
    component: props => <DepositTab {...props} type="advanced" />,
  },
  {
    value: 'deposit',
    label: t`Deposit`,
    visible: ({ isSeed }) => !isSeed,
    subTabs: [
      { value: 'deposit-one-coin', label: t`One coin`, component: props => <DepositTab {...props} type="one-coin" /> },
      { value: 'deposit-advanced', label: t`Advanced`, component: props => <DepositTab {...props} type="advanced" /> },
    ],
  },
  {
    value: 'withdraw',
    label: t`Withdraw`,
    visible: ({ isSeed }) => !isSeed,
    subTabs: [
      { value: 'withdraw-one-coin', label: t`One coin`, component: OneCoinWithdrawTab },
      { value: 'withdraw-advanced', label: t`Advanced`, component: AdvancedWithdrawTab },
    ],
  },
  { value: 'swap', label: t`Swap`, component: SwapTab, visible: ({ isSeed }) => !isSeed },
] as const satisfies FormTab<PoolQuery & { isSeed: boolean | undefined }>[]

export const PoolPage = () => {
  const { network, pool } = useParams<PoolQuery>()
  const { defaultTab } = useLocation().state as RouterState
  const { address: account, isConnecting, isConnected, connect } = useWallet()
  const { chainId, isLite } = STELLAR_NETWORKS[network]
  const blockchainId = getPricesApiBlockchainId(network)
  const poolAddress = asAddress(pool)
  const userAddress = asAddress(account)
  const params = { network, pool }
  const apiPool = q(usePoolPricesApi({ chainId, poolAddress }, !isLite))
  const volume24h = mapQuery(apiPool, pool => amount(pool.tradingVolume24h))
  const campaigns = useCampaignsByAddress(usePoolCampaigns({ network }), {
    address: poolAddress,
    formatAddress: formatCampaignAddress,
  })
  const yieldBreakdown = getStellarYieldBreakdown({ network, apiPool, campaigns })
  const netAprTooltip = maybe(yieldBreakdown.data?.tooltipData, data => (
    <NetRateTooltipContent {...data} crvToken={undefined} />
  ))
  const hasPoints = campaigns.data?.some(({ reward, symbol }) => reward?.type === 'points' || (!reward?.type && symbol))
  const config = usePoolConfig(params)
  const isSeed = usePoolIsSeed(params)
  const { query: litePool } = useLitePool(params)
  const registration = useIsRegisteredPool(params, config, litePool)
  const tokenAddresses = mapQuery(config, config => config.tokens)
  const { tokens, symbols, decimals } = usePoolTokens({ network, account, tokenAddresses })
  const composition = usePoolComposition({ ...params, tokenAddresses, symbols, decimals })
  const metrics = getMetrics(apiPool)
  const liquidityDetails = useLiquidityDetails(params, litePool, composition.totalUsd)
  const tokenName = useTokenName({ network, token: pool })
  const showChartAndActivity = !isLite && !!apiPool.data
  const chartAndActivityProps = {
    chainId,
    blockchainId,
    poolAddress: apiPool.data?.address ?? poolAddress,
    poolTokens: apiPool.data?.coins ?? [],
    userAddress,
  }
  const chart = useOhlcChart(
    { ...chartAndActivityProps, nCoins: apiPool.data?.nCoins ?? 0, isConnecting, isConnected, connect },
    showChartAndActivity,
  )
  const activityTable = usePoolActivity(
    { ...chartAndActivityProps, addressDisplay: stellarAddressDisplay },
    showChartAndActivity,
  )

  return (
    <PageState
      query={registration}
      notFound={t`Pool Not Found`}
      continueUrl={StellarPages.pools({ network })}
      userAddress={userAddress}
    >
      <DetailPageLayout
        header={
          <PoolDetailsHeader
            backHref={StellarPages.pools({ network })}
            title={q(tokenName)}
            tokens={combineQueries([tokenAddresses, ...(tokens ?? [])], (_, ...tokens) => tokens)}
            blockchainId={network}
            rightItems={
              <PoolHeaderMetrics
                netApr={mapQuery(yieldBreakdown, data => data.total)}
                netAprTooltip={netAprTooltip}
                tvl={fallbackQ(
                  composition.totalUsd,
                  mapQuery(apiPool, pool => amount(pool.tvlUsd)),
                )}
                volume24h={volume24h}
              />
            }
          />
        }
        formTabs={{
          placement: 'inline',
          content:
            isSeed.data == null ? (
              isSeed.error && <FormError error={isSeed.error} label={t`Transactions are unavailable for this pool.`} />
            ) : (
              <FormTabs menu={menu} params={{ ...params, isSeed: isSeed.data }} defaultValue={defaultTab?.toString()} />
            ),
        }}
      >
        {!litePool.data && (
          <Alert severity={litePool.isLoading ? 'info' : 'warning'} data-testid="pool-unlisted-warning">
            {litePool.isLoading
              ? t`Pool data is still loading. Some information is not available yet.`
              : t`Some pool data is unavailable from the API.`}
          </Alert>
        )}
        {maybe(campaigns.data, campaigns => (
          <CampaignRewardsBanner
            campaignRewards={campaigns}
            message={t`Liquidity providers in this pool also earn ${hasPoints ? t`points` : t`additional tokens`}!`}
          />
        ))}
        <UserPosition {...liquidityDetails} />
        {showChartAndActivity && (
          <Stack data-testid="pool-ohlc-and-activity">
            <Tabs
              menu={[
                { value: 'chart', label: t`Chart`, component: ChartTab },
                { value: 'activity', label: t`Pool activity`, component: PoolActivity },
              ]}
              params={{ chart, activityTable, volume24h }}
              variant="contained"
            />
          </Stack>
        )}
        <Stack sx={stackedCardHeadersSx}>
          {!isLite && (
            <PoolHistoricalBaseRateChart
              blockchainId={blockchainId}
              poolAddress={poolAddress}
              dailyBaseRate={mapQuery(apiPool, pool => pool.baseDailyApr)}
              weeklyBaseRate={mapQuery(apiPool, pool => pool.baseWeeklyApr)}
              userAddress={userAddress}
            />
          )}
          <PoolCampaigns campaigns={campaigns} yieldBreakdown={yieldBreakdown} totalTooltip={netAprTooltip} />
        </Stack>
        <PoolInformation
          metrics={<Metrics {...metrics} />}
          composition={<PoolComposition {...params} apiPool={apiPool} composition={composition} />}
          alerts={null}
        />
        <PoolAdvancedDetails network={network} pool={pool} tokens={tokens} litePool={litePool} />
      </DetailPageLayout>
    </PageState>
  )
}
