import { useMemo, useState } from 'react'
import { useVeCrvFeesQuery } from '@/dao/entities/vecrv-fees'
import { Pages } from '@evm-ui/shared/routes'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import type { Nullish } from '@primitives/objects.utils'
import { RouterLink } from '@ui/components/RouterLink'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { useCrvUsdSupply } from '../queries/useCrvUsdSupply.query'
import { useCurveDexVolume } from '../queries/useCurveDexVolume.query'
import { useCurveFees, useCurveVolumeAllTime } from '../queries/useCurveFees.query'
import { useTopPools } from '../queries/useTopPools.query'

const { Spacing } = SizesAndSpaces

const usd = (x: number | Nullish) => formatNumber(x, 'usd.notional')
const pct = (x: number | Nullish) => (x == null ? '–' : `${x > 0 ? '+' : ''}${formatNumber(x, 'percent.value')}`)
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

/** The front door of Insights: one sentence that says what Curve is, in live numbers. */
export const OverviewHeadline = () => {
  const allVolume = useCurveVolumeAllTime({})
  const allFees = useCurveFees({})
  return (
    <Typography variant="headingXxl" component="h1" sx={{ maxWidth: '24ch' }}>
      {t`Curve has traded ${usd(allVolume.data)} in ${YEARS_LIVE} years and paid ${usd(allFees.data?.feesAllTime)} in fees.`}
    </Typography>
  )
}

const Door = ({
  name,
  value,
  label,
  why,
  series,
  href,
}: {
  name: string
  value: string
  label: string
  why: string
  series: number[]
  href: string
}) => (
  <Card size="small" sx={{ height: '100%' }}>
    <CardActionArea component={RouterLink} href={href} sx={{ height: '100%' }}>
      <CardContent component={Stack} sx={{ gap: Spacing.sm }}>
        <Typography variant="headingXsBold" color="primary">
          {name}
        </Typography>
        <Stack>
          <Typography variant="highlightXl">{value}</Typography>
          <Typography variant="bodySRegular" color="textSecondary">
            {label}
          </Typography>
        </Stack>
        <Sparkline values={series} />
        <Typography variant="bodySRegular">{why}</Typography>
        <Typography variant="bodySBold" color="primary">
          {t`Open ${name} insights`}
        </Typography>
      </CardContent>
    </CardActionArea>
  </Card>
)

/** DEX, Llamalend and DAO, each with one number, its trend and why it matters. */
export const OverviewDoors = () => {
  const volume = useCurveDexVolume({})
  const supply = useSupplySeries()
  const distributions = useVeCrvFeesQuery({ weeks: 12 })
  const [now] = useState(Date.now)
  const daily = (volume.data ?? []).slice(-31, -1).map(x => sum(Object.values(x.values)))
  const paid = (distributions.data ?? [])
    .filter(x => x.timestamp <= now)
    .toSorted((a, b) => a.timestamp - b.timestamp)
    .map(x => Number(x.feesUsd))
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { mobile: '1fr', tablet: 'repeat(3, minmax(0, 1fr))' },
        gap: Spacing.md,
      }}
    >
      <Door
        name={t`DEX`}
        value={usd(sum(daily.slice(-7)))}
        label={t`traded in the last 7 days`}
        why={t`Where swaps happen and liquidity providers earn the fees.`}
        series={daily}
        href={Pages.analytics.dex(ETHEREUM)}
      />
      <Door
        name={t`Llamalend`}
        value={usd(supply.at(-1))}
        label={t`crvUSD in circulation`}
        why={t`Borrow against your crypto without selling it, or lend and earn interest.`}
        series={supply}
        href={Pages.analytics.llamalend(ETHEREUM)}
      />
      <Door
        name={t`DAO`}
        value={usd(paid.at(-1))}
        label={t`paid to veCRV holders last week`}
        why={t`Lock CRV to vote on where emissions go and earn a share of every fee.`}
        series={paid}
        href={Pages.analytics.dao(ETHEREUM)}
      />
    </Box>
  )
}

/** What changed since Thursday, for people who come back. */
export const OverviewThisWeek = () => {
  const distributions = useVeCrvFeesQuery({ weeks: 2 })
  const [now] = useState(Date.now)
  const next = distributions.data?.find(x => x.timestamp > now)
  const pools = useTopPools({ chain: 'ethereum' })
  const supply = useSupplySeries()
  const week = supply.slice(-8)
  const change = week.length > 1 ? (100 * week.at(-1)!) / week[0] - 100 : null
  const items = [
    { value: usd(next && Number(next.feesUsd)), label: t`heading to veCRV holders so far this week` },
    { value: pools.data?.[0]?.name ?? '–', label: t`earned the most fees on Ethereum today` },
    { value: pct(change), label: t`change in crvUSD supply over 7 days` },
  ]
  return (
    <Card size="small">
      <CardContent component={Stack} sx={{ gap: Spacing.md }}>
        <Typography variant="headingSBold" component="h2">
          {t`This week on Curve`}
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { mobile: '1fr', tablet: 'repeat(3, minmax(0, 1fr))' },
            gap: Spacing.md,
          }}
        >
          {items.map(({ value, label }) => (
            <Stack key={label}>
              <Typography variant="highlightL">{value}</Typography>
              <Typography variant="bodySRegular" color="textSecondary">
                {label}
              </Typography>
            </Stack>
          ))}
        </Box>
      </CardContent>
    </Card>
  )
}
