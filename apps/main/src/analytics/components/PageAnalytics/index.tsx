import { type ReactNode, useMemo } from 'react'
import { ChartSwitch } from '@/analytics/features/charts/components/ChartSwitch'
import { ChartSizeContext } from '@/analytics/features/charts/components/EChartsCard'
import { ActionLink } from '@/analytics/features/charts/components/LinkListCard'
import { crvUsdPages, dexPages, llamalendRoutes } from '@evm-ui/shared/routes'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { DetailPageSection } from '@ui/features/layout/DetailPageLayout/DetailPageSection'
import { DetailPageSectionNav } from '@ui/features/layout/DetailPageLayout/DetailPageSectionNav'
import { useLayoutStore } from '@ui/features/layout/store'
import { mapQuery } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { ChartBadDebt } from '../PageHome/components/ChartBadDebt'
import { ChartChainActivity } from '../PageHome/components/ChartChainActivity'
import { ChartCrvUsdDebtCeiling } from '../PageHome/components/ChartCrvUsdDebtCeiling'
import { ChartCrvUsdFeesByCollateral } from '../PageHome/components/ChartCrvUsdFeesByCollateral'
import { ChartCrvUsdPrice } from '../PageHome/components/ChartCrvUsdPrice'
import { ChartCrvUsdSupplyBreakdown } from '../PageHome/components/ChartCrvUsdSupplyBreakdown'
import { ChartCurveDexVolume } from '../PageHome/components/ChartCurveDexVolume'
import { ChartCurveTvl } from '../PageHome/components/ChartCurveTvl'
import { ChartDaoFeesByChain } from '../PageHome/components/ChartDaoFeesByChain'
import { ChartDexVolumeShare } from '../PageHome/components/ChartDexVolumeShare'
import { ChartFeesEarned } from '../PageHome/components/ChartFeesEarned'
import { ChartFeeSplitByChain } from '../PageHome/components/ChartFeeSplitByChain'
import { ChartLendMarkets } from '../PageHome/components/ChartLendMarkets'
import { ChartLiquidationsOverview } from '../PageHome/components/ChartLiquidationsOverview'
import { ChartPegKeeperProfit } from '../PageHome/components/ChartPegKeeperProfit'
import { ChartRefuelDonations } from '../PageHome/components/ChartRefuelDonations'
import { ChartScrvUsdRevenue } from '../PageHome/components/ChartScrvUsdRevenue'
import { ChartScrvUsdYield } from '../PageHome/components/ChartScrvUsdYield'
import { ChartTopPoolsByFees } from '../PageHome/components/ChartTopPoolsByFees'
import { ChartVoteIncentives } from '../PageHome/components/ChartVoteIncentives'
import { ChartYieldBasis } from '../PageHome/components/ChartYieldBasis'
import {
  EarnDexCard,
  EarnLlamalendCard,
  EcosystemProtocolsCard,
  LiquidLockersCard,
} from '../PageHome/components/EarnCards'
import { useAllDexVolume } from '../PageHome/queries/useAllDexVolume.query'
import { useChainFees } from '../PageHome/queries/useChainFees.query'
import { useCrvUsdSupply } from '../PageHome/queries/useCrvUsdSupply.query'
import { useCurveDexVolume } from '../PageHome/queries/useCurveDexVolume.query'
import { useCurveFees, useCurveVolumeAllTime } from '../PageHome/queries/useCurveFees.query'
import { useCurveTvl } from '../PageHome/queries/useCurveTvl.query'
import { useLendMarkets } from '../PageHome/queries/useLendMarkets.query'
import { usePoolsWeeklyFees } from '../PageHome/queries/usePoolsWeeklyFees.query'
import { useRefuelDonations } from '../PageHome/queries/useRefuelDonations.query'
import { useYieldBasis } from '../PageHome/queries/useYieldBasis.query'

const { BorderWidth, ButtonSize, Spacing } = SizesAndSpaces

/** Links out of analytics go to Ethereum, Curve's main chain. */
const ETHEREUM = { blockchainId: 'ethereum' }

/** Curve's first pools went live in January 2020. */
const YEARS_LIVE = (Date.now() - Date.UTC(2020, 0, 1)) / (365.25 * 86_400_000)

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const lastBy = <T extends { time: number }>(xs: T[]) => {
  const last = xs.reduce((max, x) => Math.max(max, x.time), -Infinity)
  return xs.filter(x => x.time === last)
}

/** Page anatomy, copied from the Llamalend market page: key numbers, one full-width hero chart, then two-column cards. */
const AnalyticsLayout = ({
  testId,
  metrics,
  hero,
  charts = [],
  action,
}: {
  testId: string
  metrics?: ReactNode
  hero: ReactNode
  charts?: ReactNode[]
  /** The page's one call to action, after the charts */
  action?: ReactNode
}) => (
  <Grid
    container
    spacing={Spacing.md}
    columns={{ mobile: 6, desktop: 12 }}
    sx={{ marginInline: Spacing.md, marginBlock: Spacing.md }}
    data-testid={testId}
  >
    {metrics && <Grid size={{ mobile: 6, desktop: 12 }}>{metrics}</Grid>}
    <Grid size={{ mobile: 6, desktop: 12 }}>
      <ChartSizeContext value="lg">{hero}</ChartSizeContext>
    </Grid>
    {charts.map((chart, i) => (
      // eslint-disable-next-line @eslint-react/no-array-index-key -- static list, never reordered
      <Grid key={i} size={6}>
        {chart}
      </Grid>
    ))}
    {action && <Grid size={{ mobile: 6, desktop: 12 }}>{action}</Grid>}
  </Grid>
)

const PageMetric = (props: Omit<Parameters<typeof Metric>[0], 'category'>) => (
  <Metric category="analytics.pageStats" {...props} />
)

export const PageOverview = () => {
  const tvl = useCurveTvl({})
  const volume = useCurveDexVolume({})
  const fees = useChainFees({})
  const daoFees = usePoolsWeeklyFees({})
  const allFees = useCurveFees({})
  const allVolume = useCurveVolumeAllTime({})
  return (
    <AnalyticsLayout
      testId="analytics-overview"
      metrics={
        <Stack sx={{ gap: Spacing.md }}>
          <MetricsGrid>
            <PageMetric
              label={t`TVL`}
              value={mapQuery(tvl, d => sum(lastBy(d).map(x => x.tvl)))}
              valueOptions={{ unit: 'dollar' }}
            />
            <PageMetric
              label={t`Volume, 24h`}
              value={mapQuery(volume, d => sum(Object.values(d.at(-1)?.values ?? {})))}
              valueOptions={{ unit: 'dollar' }}
            />
            <PageMetric
              label={t`Fees, 24h`}
              value={mapQuery(fees, d => sum(d.map(x => x.totalDailyFeesUSD)))}
              valueOptions={{ unit: 'dollar' }}
            />
            <PageMetric
              label={t`DAO fees, last week`}
              value={mapQuery(daoFees, d => sum(lastBy(d.map(x => ({ ...x, time: x.timestamp }))).map(x => x.feesUsd)))}
              valueOptions={{ unit: 'dollar' }}
            />
          </MetricsGrid>
          <MetricsGrid>
            <PageMetric
              label={t`Volume, all time`}
              value={mapQuery(allVolume, v => v)}
              valueOptions={{ unit: 'dollar' }}
            />
            <PageMetric
              label={t`Fees paid, all time`}
              value={mapQuery(allFees, d => d.feesAllTime)}
              valueOptions={{ unit: 'dollar' }}
            />
            <PageMetric label={t`Years live`} value={YEARS_LIVE} valueOptions={{ decimals: 1 }} />
          </MetricsGrid>
        </Stack>
      }
      hero={
        <ChartSwitch
          charts={[
            { label: t`Fees earned`, Chart: ChartFeesEarned },
            { label: t`TVL`, Chart: ChartCurveTvl },
          ]}
        />
      }
      charts={[<ChartFeeSplitByChain key="split" />, <ChartDaoFeesByChain key="dao-fees" />]}
    />
  )
}

export { PageDao } from '../PageDao'

export const PageDex = () => {
  const volume = useCurveDexVolume({})
  const all = useAllDexVolume({})
  const fees = useChainFees({})
  const share = useMemo(() => {
    const last = volume.data?.at(-2) // the last day is still in progress
    const total = all.data?.find(x => x.time === last?.time)?.volume
    return last && total ? (100 * sum(Object.values(last.values))) / total : undefined
  }, [volume.data, all.data])
  return (
    <AnalyticsLayout
      testId="analytics-dex"
      metrics={
        <MetricsGrid>
          <PageMetric
            label={t`Volume, 24h`}
            value={mapQuery(volume, d => sum(Object.values(d.at(-1)?.values ?? {})))}
            valueOptions={{ unit: 'dollar' }}
          />
          <PageMetric
            label={t`Volume, 7d`}
            value={mapQuery(volume, d => sum(d.slice(-7).flatMap(x => Object.values(x.values))))}
            valueOptions={{ unit: 'dollar' }}
          />
          <PageMetric label={t`Share of DEX volume`} value={share} valueOptions={{ unit: 'percentage' }} />
          <PageMetric
            label={t`Fees, 24h`}
            value={mapQuery(fees, d => sum(d.map(x => x.totalDailyFeesUSD)))}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
      }
      hero={
        <ChartSwitch
          charts={[
            { label: t`Volume`, Chart: ChartCurveDexVolume },
            { label: t`Share`, Chart: ChartDexVolumeShare },
          ]}
        />
      }
      charts={[
        <EarnDexCard key="earn" />,
        <ChartTopPoolsByFees key="top-pools" />,
        <ChartDaoFeesByChain key="dao-fees" />,
      ]}
      action={<ActionLink label={t`See all pools`} href={dexPages.pools(ETHEREUM)} />}
    />
  )
}

const MintTab = () => (
  <AnalyticsLayout
    testId="analytics-llamalend-mint"
    hero={<ChartCrvUsdSupplyBreakdown />}
    charts={[
      <ChartCrvUsdPrice key="price" />,
      <ChartCrvUsdFeesByCollateral key="fees" />,
      <ChartCrvUsdDebtCeiling key="ceiling" />,
      <ChartPegKeeperProfit key="pegkeepers" />,
      <ChartScrvUsdYield key="scrvusd-yield" />,
      <ChartScrvUsdRevenue key="scrvusd-revenue" />,
    ]}
    action={<ActionLink label={t`Earn with scrvUSD`} href={crvUsdPages.crvUsdStaking(ETHEREUM)} />}
  />
)

const LendTab = () => (
  <AnalyticsLayout
    testId="analytics-llamalend-lend"
    hero={<ChartLendMarkets />}
    charts={[<EarnLlamalendCard key="earn" />]}
    action={<ActionLink label={t`See all markets`} href={llamalendRoutes.markets(ETHEREUM)} />}
  />
)

const RiskTab = () => (
  <AnalyticsLayout
    testId="analytics-llamalend-risk"
    hero={<ChartBadDebt />}
    charts={[<ChartLiquidationsOverview key="liquidations" />]}
  />
)

const LLAMALEND_SECTIONS = [
  { value: 'mint', label: { default: t`Mint markets & crvUSD`, short: t`crvUSD` }, Section: MintTab },
  { value: 'lend', label: { default: t`Lending markets`, short: t`Lending` }, Section: LendTab },
  { value: 'risk', label: { default: t`Risk` }, Section: RiskTab },
] as const

/** One scrolling page with a sticky section nav, the same pattern as the Llamalend market page. */
export const PageLlamalend = () => {
  const navHeight = useLayoutStore(state => state.navHeight)
  const supply = useCrvUsdSupply({ days: 7 })
  const markets = useLendMarkets({})
  const lend = (d: NonNullable<typeof markets.data>) => Object.values(d).flat()
  return (
    <Stack
      sx={{
        marginBlockStart: Spacing.md,
        // keep a section's top clear of the global nav and the sticky section nav when jumped to
        '& section[id]': {
          scrollMarginTop: { mobile: `${navHeight}px`, tablet: `calc(${navHeight}px + ${ButtonSize.sm})` },
        },
      }}
      data-testid="analytics-llamalend"
    >
      <MetricsGrid sx={{ marginInline: Spacing.md }}>
        <PageMetric
          label={t`crvUSD supply`}
          value={mapQuery(supply, d => sum(lastBy(d.map(x => ({ ...x, time: x.timestamp }))).map(x => x.supply)))}
          valueOptions={{ unit: 'dollar' }}
        />
        <PageMetric
          label={t`Lending borrowed`}
          value={mapQuery(markets, d => sum(lend(d).map(x => x.totalDebtUsd)))}
          valueOptions={{ unit: 'dollar' }}
        />
        <PageMetric
          label={t`Lending supplied`}
          value={mapQuery(markets, d => sum(lend(d).map(x => x.totalAssetsUsd)))}
          valueOptions={{ unit: 'dollar' }}
        />
      </MetricsGrid>
      <Stack
        sx={{
          position: { tablet: 'sticky' },
          // -1 hides the nav's top border under the global nav, as on the market page
          top: { tablet: `calc(${navHeight}px - ${BorderWidth.thin})` },
          zIndex: theme => theme.zIndex.appBar - 1,
          marginBlockStart: Spacing.md,
          paddingInline: Spacing.md,
          backgroundColor: theme => theme.palette.background.default,
        }}
      >
        <DetailPageSectionNav sections={LLAMALEND_SECTIONS} />
      </Stack>
      {LLAMALEND_SECTIONS.map(({ value, Section }) => (
        <DetailPageSection key={value} id={value}>
          <Section />
        </DetailPageSection>
      ))}
    </Stack>
  )
}

export const PageEcosystem = () => {
  const yb = useYieldBasis({})
  const refuel = useRefuelDonations({})
  return (
    <AnalyticsLayout
      testId="analytics-ecosystem"
      metrics={
        <MetricsGrid>
          <PageMetric
            label={t`crvUSD lent to Yield Basis`}
            value={mapQuery(yb, d => d.history[0]?.ybTotalAllocated)}
            valueOptions={{ unit: 'dollar' }}
          />
          <PageMetric
            label={t`Yield Basis volume, 7d`}
            value={mapQuery(yb, d => d.volume.volume7d)}
            valueOptions={{ unit: 'dollar' }}
          />
          <PageMetric
            label={t`Refuel donations, 30d`}
            value={mapQuery(refuel, d => sum(d.slice(-30).map(x => x.totalUsd)))}
            valueOptions={{ unit: 'dollar' }}
          />
        </MetricsGrid>
      }
      hero={
        <Stack sx={{ gap: Spacing.md }}>
          <EcosystemProtocolsCard />
          <LiquidLockersCard />
          <ChartVoteIncentives />
        </Stack>
      }
      charts={[
        <ChartYieldBasis key="yb" />,
        <ChartRefuelDonations key="refuel" />,
        <ChartChainActivity key="activity" />,
      ]}
    />
  )
}
