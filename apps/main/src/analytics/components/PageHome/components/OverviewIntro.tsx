import { type ReactNode, useMemo, useState } from 'react'
import { useVeCrvFeesQuery } from '@/dao/entities/vecrv-fees'
import { useScrvUsdStatistics } from '@/llamalend/queries/scrvusd-statistics.query'
import { Pages } from '@evm-ui/shared/routes'
import { MAINNET_CRV_ADDRESS } from '@evm-ui/utils'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import { maybe, type Nullish } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { RouterLink } from '@ui/components/RouterLink'
import { TokenIcon } from '@ui/components/TokenIcon'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { LlamaIcon } from '@ui/icons/LlamaIcon'
import { t } from '@ui/lib/i18n'
import { CURVE_LOGO_URL } from '@ui/lib/resource.constants'
import { useVeCrvUsd, weeklyToApr } from '../../PageDao/queries'
import { useChainFees } from '../queries/useChainFees.query'
import { useCrvUsdMarkets } from '../queries/useCrvUsdMarkets.query'
import { useCrvUsdSupply } from '../queries/useCrvUsdSupply.query'
import { useCurveDexVolume } from '../queries/useCurveDexVolume.query'
import { useCurveFees, useCurveVolumeAllTime } from '../queries/useCurveFees.query'
import { useCurveTvl } from '../queries/useCurveTvl.query'

const { Spacing, IconSize } = SizesAndSpaces

const usd = (x: number | Nullish) => formatNumber(x, 'usd.notional')
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const ETHEREUM = { blockchainId: 'ethereum' }

/** Curve's first pools went live in January 2020. */
const YEARS_LIVE = Math.floor((Date.now() - Date.UTC(2020, 0, 1)) / (365.25 * 86_400_000))

/** Points of a line through `values`, scaled into a 100×32 box; decorative, so no axes. */
const sparkPoints = (values: number[]) => {
  const min = Math.min(...values)
  const range = Math.max(...values) - min || 1
  return values
    .map((v, i) => `${(100 * i) / Math.max(values.length - 1, 1)},${30 - (28 * (v - min)) / range}`)
    .join(' ')
}

const Sparkline = ({ values }: { values: number[] }) => {
  const theme = useTheme()
  return (
    <Box
      component="svg"
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      aria-hidden="true"
      sx={{ width: '100%', height: 48 }}
    >
      {values.length > 1 && (
        <polyline
          points={sparkPoints(values)}
          fill="none"
          stroke={theme.palette.primary.main}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </Box>
  )
}

/** Daily totals of crvUSD supply across markets, oldest first. */
const useSupplySeries = () => {
  const { data } = useCrvUsdSupply({ days: 30 })
  return useMemo(() => {
    // Sum the markets per snapshot, then keep each day's last snapshot.
    const bySnapshot = new Map<number, number>()
    data?.forEach(x => {
      const time = new Date(x.timestamp).getTime()
      bySnapshot.set(time, (bySnapshot.get(time) ?? 0) + x.supply)
    })
    const byDay = new Map<number, number>()
    ;[...bySnapshot.entries()]
      .toSorted(([a], [b]) => a - b)
      .forEach(([time, v]) => byDay.set(new Date(time).setUTCHours(0, 0, 0, 0), v))
    return [...byDay.values()]
  }, [data])
}

/** A number inside the headline, in the accent color so the live figures stand out from the sentence. */
const Live = ({ value }: { value: number | Nullish }) => (
  <Box component="span" sx={{ color: 'primary.main' }}>
    {usd(value)}
  </Box>
)

/** The front door of Insights: one sentence that says what Curve is, in live numbers. */
export const OverviewHeadline = () => {
  const allVolume = useCurveVolumeAllTime({})
  const allFees = useCurveFees({})
  return (
    <Typography variant="headingXxl" component="h1" sx={{ maxWidth: '24ch' }}>
      {t`Curve has traded`} <Live value={allVolume.data} /> {t`in ${YEARS_LIVE} years and paid`}{' '}
      <Live value={allFees.data?.feesAllTime} /> {t`in fees.`}
    </Typography>
  )
}

const Door = ({
  name,
  icon,
  series,
  href,
  children,
}: {
  name: string
  icon: ReactNode
  series: number[]
  href: string
  /** The door's Metrics */
  children: ReactNode
}) => (
  <Card size="small" sx={{ height: '100%' }}>
    <CardActionArea component={RouterLink} href={href} sx={{ height: '100%' }}>
      {/* The trend and link sit at the bottom, so they line up across cards whose metrics and copy differ in height */}
      <CardContent component={Stack} sx={{ gap: Spacing.md, height: '100%', boxSizing: 'border-box' }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.sm }}>
          {icon}
          <Typography variant="headingXsBold" color="primary">
            {name}
          </Typography>
        </Stack>
        <MetricsGrid variant="fill">{children}</MetricsGrid>
        <Stack sx={{ gap: Spacing.sm, marginBlockStart: 'auto' }}>
          <Sparkline values={series} />
          <Typography variant="bodySBold" color="primary">
            {t`Open ${name} insights`}
          </Typography>
        </Stack>
      </CardContent>
    </CardActionArea>
  </Card>
)

const DoorMetric = ({
  label,
  value,
  unit = 'dollar',
}: {
  label: string
  value: number | Nullish
  unit?: 'dollar' | 'percentage'
}) => <Metric category="analytics.chartStats" label={label} value={value ?? undefined} valueOptions={{ unit }} />

/** DEX, Llamalend and DAO, each with the two numbers a would-be LP, saver, borrower or locker looks for, and a trend line. They replace the page's metric row. */
export const OverviewDoors = () => {
  const tvl = useCurveTvl({})
  const volume = useCurveDexVolume({})
  const fees = useChainFees({})
  const supply = useSupplySeries()
  const scrvUsd = useScrvUsdStatistics({})
  const mint = useCrvUsdMarkets({})
  // Debt-weighted base rate of the mint markets, before collateral yield: what a new borrower typically pays.
  const borrowRate = maybe(mint.data, xs => {
    const debt = sum(xs.map(x => x.borrowedUsd))
    return debt ? sum(xs.map(x => x.borrowApr * x.borrowedUsd)) / debt : undefined
  })
  const distributions = useVeCrvFeesQuery({ weeks: 12 })
  const veCrvUsd = useVeCrvUsd()
  const [now] = useState(Date.now)
  const daily = (volume.data ?? []).slice(-31, -1).map(x => sum(Object.values(x.values)))
  const lastTvl = tvl.data && Math.max(...tvl.data.map(x => x.time))
  const sorted = (distributions.data ?? []).toSorted((a, b) => a.timestamp - b.timestamp)
  const paid = sorted.filter(x => x.timestamp <= now).map(x => Number(x.feesUsd))
  // The distributor dates the payout being filled by its payout day, so it is the one in the future.
  const next = sorted.find(x => x.timestamp > now)
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { mobile: '1fr', desktop: 'repeat(3, minmax(0, 1fr))' },
        gap: Spacing.md,
      }}
    >
      <Door
        name={t`DEX`}
        icon={<Box component="img" src={CURVE_LOGO_URL} alt="" sx={{ width: IconSize.md, height: IconSize.md }} />}
        series={daily}
        href={Pages.analytics.dex(ETHEREUM)}
      >
        <DoorMetric label={t`TVL`} value={tvl.data && sum(tvl.data.filter(x => x.time === lastTvl).map(x => x.tvl))} />
        <DoorMetric label={t`Fees, 24h`} value={fees.data && sum(fees.data.map(x => x.totalDailyFeesUSD))} />
      </Door>
      <Door
        name={t`Llamalend`}
        icon={<LlamaIcon sx={{ width: IconSize.md, height: IconSize.md }} />}
        series={supply}
        href={Pages.analytics.llamalend(ETHEREUM)}
      >
        <DoorMetric label={t`Save with scrvUSD`} value={scrvUsd.data?.apyProjected} unit="percentage" />
        <DoorMetric label={t`Borrow crvUSD at`} value={borrowRate} unit="percentage" />
      </Door>
      <Door
        name={t`DAO`}
        icon={<TokenIcon blockchainId="ethereum" token={{ address: MAINNET_CRV_ADDRESS }} size="mui-md" />}
        series={paid}
        href={Pages.analytics.dao(ETHEREUM)}
      >
        {/* Same as Insights › DAO: last week's payout, annualised over the value of all veCRV */}
        <DoorMetric
          label={t`veCRV APR`}
          value={maybe(paid.at(-1), fees => maybe(veCrvUsd.data, usd => weeklyToApr(fees, usd)))}
          unit="percentage"
        />
        <DoorMetric label={t`Fees this week, so far`} value={next && Number(next.feesUsd)} />
      </Door>
    </Box>
  )
}
