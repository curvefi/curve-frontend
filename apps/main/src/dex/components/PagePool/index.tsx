import { useEffect, useMemo } from 'react'
import { isAddressEqual } from 'viem'
import { useConnection } from 'wagmi'
import { PoolCampaignRewardsBanner } from '@/dex/components/PagePool/components/PoolCampaignRewardsBanner'
import { TabGuard } from '@/dex/components/PagePool/components/TabGuard'
import { FormDepositStake } from '@/dex/components/PagePool/Deposit/components/FormDepositStake'
import { FormStake } from '@/dex/components/PagePool/Deposit/components/FormStake'
import { LegacyFormDeposit } from '@/dex/components/PagePool/Deposit/components/LegacyFormDeposit'
import { PoolAdvancedDetails } from '@/dex/components/PagePool/PoolAdvancedDetails'
import { PoolHistoricalBaseRateChart } from '@/dex/components/PagePool/PoolHistoricalBaseRateChart'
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
import { AdvancedDepositTab, OneCoinDepositTab } from '@/dex/features/deposit/components/DepositTab'
import { DepositRewardForm } from '@/dex/features/deposit-gauge-reward/ui/DepositRewardForm'
import { usePoolContext } from '@/dex/features/pool-context'
import { PoolComposition } from '@/dex/features/pool-information/components/PoolComposition'
import { useMetrics } from '@/dex/features/pool-information/hooks/useMetrics'
import { usePointsCampaigns } from '@/dex/features/pool-information/hooks/usePointsCampaigns'
import { useYieldBreakdown } from '@/dex/features/pool-information/hooks/useYieldBreakdown'
import { SwapTab } from '@/dex/features/swap/components/SwapTab'
import { usePoolPositionDetails } from '@/dex/features/user-position/hooks/usePoolPositionDetails'
import { PoolPositionEmptyState } from '@/dex/features/user-position/PoolPositionEmptyState'
import { AdvancedWithdrawTab } from '@/dex/features/withdraw/components/AdvancedWithdrawTab'
import { OneCoinWithdrawTab } from '@/dex/features/withdraw/components/OneCoinWithdrawTab'
import { usePoolAlert } from '@/dex/hooks/usePoolAlert'
import { useTokenAlert } from '@/dex/hooks/useTokenAlert'
import { hasWrapped } from '@/dex/pool.utils'
import { usePoolCurrencyReserves } from '@/dex/queries/pool-currency-reserves.query'
import { usePoolTvl } from '@/dex/queries/pool-tvl.query'
import { usePoolVolume } from '@/dex/queries/pool-volume.query'
import { alertTypeToSeverity } from '@/dex/utils/alert.utils'
import { getPricesApiBlockchainId } from '@curvefi/prices-api'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { isLiteChain } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { useNewPoolForms } from '@evm-ui/hooks/useFeatureFlags'
import { dexPages } from '@evm-ui/shared/routes'
import { evmAddressDisplay } from '@evm-ui/utils'
import { MAINNET_CRV } from '@evm-ui/utils/address'
import Stack from '@mui/material/Stack'
import { zip } from '@primitives/array.utils'
import { maybe, maybes } from '@primitives/objects.utils'
import { FormError } from '@ui/features/forms/FormError'
import { type FormTab, FormTabs } from '@ui/features/forms/tabs/FormTabs'
import { DetailPageLayout } from '@ui/features/layout/DetailPageLayout/DetailPageLayout'
import { PointsCampaigns } from '@ui/features/points-campaigns/PointsCampaigns'
import { NetRateTooltipContent } from '@ui/features/pool-list/cells/NetRateTooltipContent'
import { Alerts } from '@ui/features/pools/Alerts'
import { PoolDetailsHeader } from '@ui/features/pools/PoolDetailsHeader'
import { PoolHeaderMetrics } from '@ui/features/pools/PoolHeaderMetrics'
import { PoolInformation } from '@ui/features/pools/PoolInformation'
import { Metrics } from '@ui/features/pools/PoolInformationMetrics'
import { UserPosition } from '@ui/features/pools/UserPosition'
import { YieldBreakdown } from '@ui/features/pools/yield-breakdown/YieldBreakdown'
import { combineQueries } from '@ui/features/queries/combine'
import { fallbackQ, mapQuery, q } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { useLocation } from '@ui/hooks/router'
import { usePreviousValue } from '@ui/hooks/usePreviousValue'
import { amount } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { stackedCardHeadersSx } from '@ui/lib/mui'
import { PoolAlertBanner } from '../PoolAlertBanner'
import { OhlcAndActivity } from './components/OhlcAndActivity'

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
      { value: 'UNSTAKE', label: t`Unstake`, component: FormUnstake },
      { value: 'CLAIM', label: t`Claim Rewards`, component: FormClaim },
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
    isWrapped,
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

  const currencyReserves = usePoolCurrencyReserves({ chainId, poolAddress, isWrapped })
  const tvl = usePoolTvl({ chainId, poolAddress })
  const volume = usePoolVolume({ chainId, poolAddress })
  const { tooltipData: netAprTooltip, ...yieldBreakdown } = useYieldBreakdown({ chainId, poolAddress })
  const metrics = useMetrics()
  const positionDetails = usePoolPositionDetails()
  const { address: userAddress, isConnecting, isConnected } = useConnection()
  const { connect } = useWallet()
  const pricesApiChain = getPricesApiBlockchainId(blockchainId)
  const pointsCampaigns = usePointsCampaigns({ chainId, poolAddress })

  const currentSeed = mapQuery(
    fallbackQ(
      mapQuery(currencyReserves, reserves => reserves.tokens.map(({ balance }) => +balance)),
      mapQuery(apiPool, pool => pool.balances),
    ),
    balances => (balances?.length ? balances.every(balance => balance === 0) : null),
  )

  // Keep the last loaded status while reserve data is temporarily unavailable, including wrapped-mode changes.
  const seed = q({ ...currentSeed, data: usePreviousValue(currentSeed.data) })

  useEffect(() => {
    if (currentSeed.data && hasWrapped(pool.data)) setIsWrapped(true)
  }, [currentSeed.data, pool.data, setIsWrapped])

  const { signerAddress } = curve ?? {}
  const { data: gaugeManager } = useGaugeManager({ chainId, poolAddress })
  const { data: rewardDistributors } = useGaugeRewardsDistributors({ chainId, poolAddress, userAddress: signerAddress })

  const tabParams = useMemo(
    () => ({
      params,
      poolAlert,
      maxSlippage,
      seed,
      isGaugeManager: !!(gaugeManager && signerAddress && isAddressEqual(gaugeManager, signerAddress)),
      isRewardsDistributor: maybes([rewardDistributors, signerAddress], (rewardDistributors, signerAddress) =>
        Object.values(rewardDistributors).some(distributorId => isAddressEqual(distributorId, signerAddress)),
      ),
    }),
    [params, poolAlert, maxSlippage, seed, gaugeManager, signerAddress, rewardDistributors],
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
                netApr={yieldBreakdown.total}
                netAprTooltip={maybe(netAprTooltip.data, data => (
                  <NetRateTooltipContent {...data} crvToken={MAINNET_CRV} />
                ))}
                tvl={fallbackQ(
                  mapQuery(tvl, tvl => amount(tvl)),
                  mapQuery(apiPool, pool => amount(pool.tvlUsd)),
                )}
                volume24h={fallbackQ(
                  mapQuery(volume, volume => amount(volume)),
                  mapQuery(apiPool, pool => amount(pool.tradingVolume24h)),
                )}
              />
            }
          />
        }
        formTabs={{
          content: newPoolForms ? (
            seed.data == null ? (
              seed.error && <FormError error={seed.error} label={t`Transactions are unavailable for this pool.`} />
            ) : (
              <FormTabs menu={menu} params={tabParams} defaultValue={defaultTab} />
            )
          ) : (
            <FormTabs menu={legacyMenu} params={tabParams} defaultValue={defaultTab} />
          ),
        }}
      >
        <PoolCampaignRewardsBanner />
        <UserPosition
          blockchainId={blockchainId}
          {...positionDetails}
          tabLabel={t`Your position`}
          emptyState={<PoolPositionEmptyState balance={positionDetails.metrics.lpTokenTotal} />}
        />
        {!isLiteChain(chainId) && apiPool.data && (
          <OhlcAndActivity
            chainId={chainId}
            blockchainId={pricesApiChain}
            pricesApiPoolData={apiPool.data}
            userAddress={userAddress}
            isConnecting={isConnecting}
            isConnected={isConnected}
            connect={connect}
            addressDisplay={evmAddressDisplay}
          />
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
            {...yieldBreakdown}
            totalTooltip={maybe(netAprTooltip.data, data => (
              <NetRateTooltipContent {...data} crvToken={MAINNET_CRV} />
            ))}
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
