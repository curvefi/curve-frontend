import type { ReactNode } from 'react'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { ChartBadDebt } from './components/ChartBadDebt'
import { ChartChainActivity } from './components/ChartChainActivity'
import { ChartCrvUsdDebtCeiling } from './components/ChartCrvUsdDebtCeiling'
import { ChartCrvUsdFeesByCollateral } from './components/ChartCrvUsdFeesByCollateral'
import { ChartCrvUsdPrice } from './components/ChartCrvUsdPrice'
import { ChartCrvUsdSupplyBreakdown } from './components/ChartCrvUsdSupplyBreakdown'
import { ChartCurveDexVolume } from './components/ChartCurveDexVolume'
import { ChartCurveTvl } from './components/ChartCurveTvl'
import { ChartDaoFeesByChain } from './components/ChartDaoFeesByChain'
import { ChartDexVolumeShare } from './components/ChartDexVolumeShare'
import { ChartFeeSplitByChain } from './components/ChartFeeSplitByChain'
import { ChartLendMarkets } from './components/ChartLendMarkets'
import { ChartLiquidationsOverview } from './components/ChartLiquidationsOverview'
import { ChartPegKeeperProfit } from './components/ChartPegKeeperProfit'
import { ChartRefuelDonations } from './components/ChartRefuelDonations'
import { ChartScrvUsdRevenue } from './components/ChartScrvUsdRevenue'
import { ChartScrvUsdYield } from './components/ChartScrvUsdYield'
import { ChartTopPoolsByFees } from './components/ChartTopPoolsByFees'
import { ChartVeCrvDistributions } from './components/ChartVeCrvDistributions'
import { ChartYieldBasis } from './components/ChartYieldBasis'

const { Spacing } = SizesAndSpaces

const Section = ({ title, charts }: { title: string; charts: Record<string, ReactNode> }) => (
  <>
    <Grid size={{ mobile: 6, desktop: 12 }} sx={{ marginBlockStart: Spacing.md }}>
      <Typography variant="headingSBold">{title}</Typography>
    </Grid>
    {Object.entries(charts).map(([key, chart]) => (
      <Grid key={key} size={6}>
        {chart}
      </Grid>
    ))}
  </>
)

export const PageHome = () => (
  <Grid
    container
    spacing={Spacing.md}
    columns={{ mobile: 6, desktop: 12 }}
    sx={{ marginInline: Spacing.md, marginBlockStart: Spacing.md, marginBlockEnd: Spacing.xxl }}
    data-testid="analytics-home"
  >
    <Section
      title={t`Overview`}
      charts={{
        tvl: <ChartCurveTvl />,
        volume: <ChartCurveDexVolume />,
        'dao-fees': <ChartDaoFeesByChain />,
        share: <ChartDexVolumeShare />,
        'fee-split': <ChartFeeSplitByChain />,
      }}
    />
    <Section
      title={t`crvUSD and scrvUSD`}
      charts={{
        supply: <ChartCrvUsdSupplyBreakdown />,
        price: <ChartCrvUsdPrice />,
        fees: <ChartCrvUsdFeesByCollateral />,
        ceiling: <ChartCrvUsdDebtCeiling />,
        pegkeepers: <ChartPegKeeperProfit />,
        'scrvusd-yield': <ChartScrvUsdYield />,
        'scrvusd-revenue': <ChartScrvUsdRevenue />,
      }}
    />
    <Section
      title={t`Lending`}
      charts={{ lend: <ChartLendMarkets />, liquidations: <ChartLiquidationsOverview />, 'bad-debt': <ChartBadDebt /> }}
    />
    <Section title={t`Revenue`} charts={{ vecrv: <ChartVeCrvDistributions />, 'top-pools': <ChartTopPoolsByFees /> }} />
    <Section
      title={t`Activity and ecosystem`}
      charts={{
        activity: <ChartChainActivity />,
        'yield-basis': <ChartYieldBasis />,
        refuel: <ChartRefuelDonations />,
      }}
    />
  </Grid>
)
