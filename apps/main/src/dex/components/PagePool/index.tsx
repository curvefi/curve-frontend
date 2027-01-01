import { useEffect, useMemo } from 'react'
import { isAddressEqual } from 'viem'
import { useConnection } from 'wagmi'
import { PoolCampaignRewardsBanner } from '@/dex/components/PagePool/components/PoolCampaignRewardsBanner'
import { TabGuard } from '@/dex/components/PagePool/components/TabGuard'
import { FormDepositStake } from '@/dex/components/PagePool/Deposit/components/FormDepositStake'
import { FormStake } from '@/dex/components/PagePool/Deposit/components/FormStake'
import { LegacyFormDeposit } from '@/dex/components/PagePool/Deposit/components/LegacyFormDeposit'
import { PoolAdvancedDetails } from '@/dex/components/PagePool/PoolAdvancedDetails'
import { Swap } from '@/dex/components/PagePool/Swap'
import type { PageTransferProps, TransferTabsParams } from '@/dex/components/PagePool/types'
import {
  getDepositTabAlert,
  getSlippageType,
  getSwapTabAlert,
  getWithdrawTabAlert,
} from '@/dex/components/PagePool/utils'
import { FormClaim } from '@/dex/components/PagePool/Withdraw/components/FormClaim'
import { FormUnstake } from '@/dex/components/PagePool/Withdraw/components/FormUnstake'
import { FormWithdraw } from '@/dex/components/PagePool/Withdraw/components/FormWithdraw'
import { useGaugeManager, useGaugeRewardsDistributors } from '@/dex/entities/gauge/model/gauge.query'
import { AddRewardTokenForm } from '@/dex/features/add-gauge-reward-token/ui/AddRewardTokenForm'
import { PoolRewards } from '@/dex/features/claim/PoolRewards'
import { AdvancedDepositTab, OneCoinDepositTab } from '@/dex/features/deposit/components/DepositTab'
import { DepositRewardForm } from '@/dex/features/deposit-gauge-reward/ui/DepositRewardForm'
import { usePoolContext } from '@/dex/features/pool-context'
import { PoolComposition } from '@/dex/features/pool-information/components/PoolComposition'
import { useMetrics } from '@/dex/features/pool-information/hooks/useMetrics'
import { usePointsCampaigns } from '@/dex/features/pool-information/hooks/usePointsCampaigns'
import { useYieldBreakdown } from '@/dex/features/pool-information/hooks/useYieldBreakdown'
import { StakeForm } from '@/dex/features/stake/StakeForm'
import { UnstakeForm } from '@/dex/features/stake/UnstakeForm'
import { SwapTab } from '@/dex/features/swap/components/SwapTab'
import { usePoolPositionDetails } from '@/dex/features/user-position/hooks/usePoolPositionDetails'
import { AdvancedWithdrawTab } from '@/dex/features/withdraw/components/AdvancedWithdrawTab'
import { OneCoinWithdrawTab } from '@/dex/features/withdraw/components/OneCoinWithdrawTab'
import { usePoolAlert } from '@/dex/hooks/usePoolAlert'
import { usePoolIsSeed } from '@/dex/hooks/usePoolIsSeed'
import { useTokenAlert } from '@/dex/hooks/useTokenAlert'
import { hasWrapped } from '@/dex/pool.utils'
import { usePoolTvl } from '@/dex/queries/pool-tvl.query'
import { usePoolVolume } from '@/dex/queries/pool-volume.query'
import { alertTypeToSeverity } from '@/dex/utils/alert.utils'
import { getPricesApiBlockchainId } from '@curvefi/prices-api'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { isLiteChain } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { useNewPoolForms } from '@evm-ui/hooks/useFeatureFlags'
import { dexPages } from '@evm-ui/shared/routes'
import { evmAddressDisplay, isValidAddress } from '@evm-ui/utils'
import { MAINNET_CRV } from '@evm-ui/utils/address'
import Stack from '@mui/material/Stack'
import { zip } from '@primitives/array.utils'
import { maybe, maybes } from '@primitives/objects.utils'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { FormError } from '@ui/features/forms/FormError'
import { type FormTab, FormTabs } from '@ui/features/forms/tabs/FormTabs'
import { PAGE_SPACING } from '@ui/features/layout/DetailPageLayout/constants'
import { DetailPageLayout } from '@ui/features/layout/DetailPageLayout/DetailPageLayout'
import { PointsCampaigns } from '@ui/features/points-campaigns/PointsCampaigns'
import { NetRateTooltipContent } from '@ui/features/pool-list/cells/NetRateTooltipContent'
import { Alerts } from '@ui/features/pools/Alerts'
import { PoolHistoricalBaseRateChart } from '@ui/features/pools/historical-base-rate/PoolHistoricalBaseRateChart'
import { usePoolActivity } from '@ui/features/pools/pool-activity/hooks/usePoolActivity'
import { PoolActivity } from '@ui/features/pools/pool-activity/PoolActivity'
import { ChartTab } from '@ui/features/pools/pool-ohlc/ChartTab'
import { useOhlcChart } from '@ui/features/pools/pool-ohlc/hooks/useOhlcChart'
import { PoolDetailsHeader } from '@ui/features/pools/PoolDetailsHeader'
import { PoolHeaderMetrics } from '@ui/features/pools/PoolHeaderMetrics'
import { PoolInformation } from '@ui/features/pools/PoolInformation'
import { Metrics } from '@ui/features/pools/PoolInformationMetrics'
import { UserPosition } from '@ui/features/pools/UserPosition'
import { YieldBreakdown } from '@ui/features/pools/yield-breakdown/YieldBreakdown'
import { combineQueries } from '@ui/features/queries/combine'
import { fallbackQ, mapQuery } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { useLocation } from '@ui/hooks/router'
import { amount } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { stackedCardHeadersSx } from '@ui/lib/mui'
import { PoolAlertBanner } from '../PoolAlertBanner'

const legacyMenu = [
  {
    value: 'deposit',
    label: t`Deposit`,
    subTabs: [
      {
        value: 'DEPOSIT',
        label: t`Deposit`,
        component: props => <TabGuard alert={getDepositTabAlert} otherwise={LegacyFormDeposit} {...props} />,
      },
      {
        value: 'STAKE',
        label: t`Stake`,
        component: props => <TabGuard alert={getDepositTabAlert} otherwise={FormStake} {...props} />,
      },
      {
        value: 'DEPOSIT_STAKE',
        label: t`Deposit & Stake`,
        component: props => <TabGuard alert={getDepositTabAlert} otherwise={FormDepositStake} {...props} />,
      },
    ],
  },
  {
    value: 'withdraw',
    label: t`Withdraw`,
    subTabs: [
      {
        value: 'WITHDRAW',
        label: t`Withdraw`,
        component: props => <TabGuard alert={getWithdrawTabAlert} otherwise={FormWithdraw} {...props} />,
      },
      { value: 'UNSTAKE', label: t`Unstake`, component: FormUnstake },
      { value: 'CLAIM', label: t`Claim Rewards`, component: FormClaim },
    ],
  },
  {
    value: 'swap',
    label: t`Swap`,
    component: props => <TabGuard alert={getSwapTabAlert} otherwise={Swap} {...props} />,
  },
  {
    value: 'manage-gauge',
    label: t`Gauge`,
    visible: p => !!p.isGaugeManager || !!p.isRewardsDistributor,
    subTabs: [
      {
        value: 'add_reward',
        label: t`Add Reward`,
        visible: p => !!p.isGaugeManager,
        component: () => <AddRewardTokenForm />,
      },
      {
        value: 'deposit_reward',
        label: t`Deposit Reward`,
        visible: p => !!p.isRewardsDistributor,
        component: () => <DepositRewardForm />,
      },
    ],
  },
] as const satisfies FormTab<TransferTabsParams>[]

const menu = [
  {
    value: 'seed-pool',
    label: t`Seed pool`,
    visible: ({ seed }) => seed.data === true,
    component: props => <TabGuard alert={getDepositTabAlert} otherwise={AdvancedDepositTab} {...props} />,
  },
  {
    value: 'deposit',
    label: t`Deposit`,
    visible: ({ seed }) => seed.data === false,
    subTabs: [
      {
        value: 'deposit-one-coin',
        label: t`One coin`,
        component: props => <TabGuard alert={getDepositTabAlert} otherwise={OneCoinDepositTab} {...props} />,
      },
      {
        value: 'DEPOSIT',
        label: t`Advanced`,
        component: props => <TabGuard alert={getDepositTabAlert} otherwise={AdvancedDepositTab} {...props} />,
      },
    ],
  },
  {
    value: 'withdraw',
    label: t`Withdraw`,
    visible: ({ seed }) => seed.data === false,
    subTabs: [
      {
        value: 'withdraw-advanced',
        label: t`Balanced`,
        component: props => <TabGuard alert={getWithdrawTabAlert} otherwise={AdvancedWithdrawTab} {...props} />,
      },
      {
        value: 'withdraw-one-coin',
        label: t`One coin`,
        component: props => <TabGuard alert={getWithdrawTabAlert} otherwise={OneCoinWithdrawTab} {...props} />,
      },
    ],
  },
  {
    value: 'stake',
    label: t`Stake`,
    visible: ({ seed, hasGauge }) => seed.data === false && hasGauge === true,
    subTabs: [
      {
        value: 'STAKE',
        label: t`Stake`,
        component: props => <TabGuard alert={getDepositTabAlert} otherwise={StakeForm} {...props} />,
      },
      { value: 'UNSTAKE', label: t`Unstake`, component: UnstakeForm },
    ],
  },
  {
    value: 'swap',
    label: t`Swap`,
    visible: ({ seed }) => seed.data === false,
    component: props => <TabGuard alert={getSwapTabAlert} otherwise={SwapTab} {...props} />,
  },
  {
    value: 'manage-gauge',
    label: t`Gauge`,
    visible: p => p.seed.data === false && (!!p.isGaugeManager || !!p.isRewardsDistributor),
    subTabs: [
      {
        value: 'add_reward',
        label: t`Add Reward`,
        visible: p => !!p.isGaugeManager,
        component: () => <AddRewardTokenForm />,
      },
      {
        value: 'deposit_reward',
        label: t`Deposit Reward`,
        visible: p => !!p.isRewardsDistributor,
        component: () => <DepositRewardForm />,
      },
    ],
  },
] as const satisfies FormTab<TransferTabsParams>[]

/** Replaces old form-specific pool URLs for expanded-row links that should open a specific form tab. */
type PoolRouteState = { defaultTab?: (typeof menu)[number]['value'] }

export const Transfer = (pageTransferProps: PageTransferProps) => {
  const { params } = pageTransferProps
  const newPoolForms = useNewPoolForms()
  const {
    chainId,
    blockchainId,
    poolAddress,
    pool,
    apiPool,
    api: curve,
    setIsWrapped,
    tokens,
    tokenAddresses,
    tokenAddressesAll: { data: tokenAddressesAll },
  } = usePoolContext()

  const poolAlert = usePoolAlert({
    blockchainId,
    poolAddress,
    hasVyperVulnerability: pool.data?.hasVyperVulnerability(),
  })
  const tokenAlert = useTokenAlert(tokenAddressesAll)
  const maxSlippage = useUserProfileStore(state => state.maxSlippage[getSlippageType(pool.data) ?? 'stable'])

  const { state } = useLocation()
  const defaultTab = (state as PoolRouteState).defaultTab

  const seed = usePoolIsSeed({ chainId, poolAddress })
  const tvl = usePoolTvl({ chainId, poolAddress })
  const volume24h = fallbackQ(
    mapQuery(usePoolVolume({ chainId, poolAddress }), volume => amount(volume)),
    mapQuery(apiPool, pool => amount(pool.tradingVolume24h)),
  )
  const yieldBreakdown = useYieldBreakdown({ chainId, poolAddress })
  const totalApr = mapQuery(yieldBreakdown, data => data.total)
  const netAprTooltip = maybe(yieldBreakdown.data?.tooltipData, data => (
    <NetRateTooltipContent {...data} crvToken={MAINNET_CRV} />
  ))
  const metrics = useMetrics()
  const positionDetails = usePoolPositionDetails()
  const { address: userAddress, isConnecting, isConnected } = useConnection()
  const { connect } = useWallet()
  const pricesApiChain = getPricesApiBlockchainId(blockchainId)
  const pointsCampaigns = usePointsCampaigns({ chainId, poolAddress })
  const showChartAndActivity = !isLiteChain(chainId) && !!apiPool.data
  const chartAndActivityProps = {
    chainId,
    blockchainId: pricesApiChain,
    poolAddress: apiPool.data?.address ?? poolAddress,
    poolTokens: apiPool.data?.coins,
    userAddress,
  }
  const chart = useOhlcChart(
    { ...chartAndActivityProps, nCoins: apiPool.data?.nCoins, isConnecting, isConnected, connect },
    showChartAndActivity,
  )
  const activityTable = usePoolActivity(
    { ...chartAndActivityProps, addressDisplay: evmAddressDisplay },
    showChartAndActivity,
  )

  useEffect(() => {
    if (seed.data && hasWrapped(pool.data)) setIsWrapped(true)
  }, [seed.data, pool.data, setIsWrapped])

  const { signerAddress } = curve ?? {}
  const { data: gaugeManager } = useGaugeManager({ chainId, poolAddress })
  const { data: rewardDistributors } = useGaugeRewardsDistributors({ chainId, poolAddress, userAddress: signerAddress })

  const tabParams = useMemo(
    () => ({
      params,
      poolAlert,
      maxSlippage,
      seed,
      hasGauge: maybe(pool.data, p => isValidAddress(p.gauge.address)),
      isGaugeManager: !!(gaugeManager && signerAddress && isAddressEqual(gaugeManager, signerAddress)),
      isRewardsDistributor: maybes([rewardDistributors, signerAddress], (rewardDistributors, signerAddress) =>
        Object.values(rewardDistributors).some(distributorId => isAddressEqual(distributorId, signerAddress)),
      ),
    }),
    [params, poolAlert, maxSlippage, seed, pool.data, gaugeManager, signerAddress, rewardDistributors],
  )

  return (
    <>
      {poolAlert?.banner && (
        <PoolAlertBanner
          alertType={poolAlert.alertType}
          banner={poolAlert.banner}
          network={blockchainId}
          poolAddress={poolAddress}
        />
      )}
      <DetailPageLayout
        header={
          <PoolDetailsHeader
            backHref={dexPages.pools({ blockchainId })}
            title={mapQuery(pool, pool => pool.name)}
            tokens={combineQueries([tokens, tokenAddresses], (tokens, tokenAddresses) =>
              zip(tokens, tokenAddresses)
                .filter(([, address]) => address)
                .map(([symbol, address]) => ({ symbol, address })),
            )}
            blockchainId={blockchainId}
            rightItems={
              <PoolHeaderMetrics
                netApr={totalApr}
                netAprTooltip={netAprTooltip}
                tvl={fallbackQ(
                  mapQuery(tvl, tvl => amount(tvl)),
                  mapQuery(apiPool, pool => amount(pool.tvlUsd)),
                )}
                volume24h={volume24h}
              />
            }
          />
        }
        formTabs={{
          content: newPoolForms ? (
            seed.data == null ? (
              seed.error && <FormError error={seed.error} label={t`Transactions are unavailable for this pool.`} />
            ) : (
              <Stack sx={{ gap: PAGE_SPACING }}>
                <FormTabs menu={menu} params={tabParams} defaultValue={defaultTab} />
                <PoolRewards />
              </Stack>
            )
          ) : (
            <FormTabs menu={legacyMenu} params={tabParams} defaultValue={defaultTab} />
          ),
        }}
      >
        <PoolCampaignRewardsBanner />
        <UserPosition {...positionDetails} />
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
          {!isLiteChain(chainId) && (
            <PoolHistoricalBaseRateChart
              blockchainId={pricesApiChain}
              poolAddress={poolAddress}
              dailyBaseRate={mapQuery(apiPool, pool => pool.baseDailyApr)}
              weeklyBaseRate={mapQuery(apiPool, pool => pool.baseWeeklyApr)}
              userAddress={userAddress}
            />
          )}
          <YieldBreakdown
            rows={mapQuery(yieldBreakdown, data => data.rows)}
            total={totalApr}
            maxBoostTotal={mapQuery(yieldBreakdown, data => data.maxBoostTotal)}
            totalTooltip={netAprTooltip}
          />
          <PointsCampaigns {...pointsCampaigns} />
        </Stack>
        <PoolInformation
          metrics={<Metrics {...metrics} />}
          composition={<PoolComposition />}
          alerts={
            <Alerts
              poolAlert={
                !!poolAlert &&
                !poolAlert.isDisableDeposit &&
                !poolAlert.isInformationOnlyAndShowInForm && {
                  severity: alertTypeToSeverity[poolAlert.alertType],
                  message: poolAlert.message ?? poolAlert.banner?.subtitle,
                }
              }
              tokenAlert={
                !!tokenAlert?.isInformationOnly && {
                  severity: alertTypeToSeverity[tokenAlert.alertType],
                  message: tokenAlert.message ?? poolAlert?.banner?.subtitle,
                }
              }
            />
          }
        />
        <PoolAdvancedDetails />
      </DetailPageLayout>
    </>
  )
}
