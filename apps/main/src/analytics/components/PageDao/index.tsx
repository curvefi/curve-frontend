import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { ChartVoteIncentives } from '../PageHome/components/ChartVoteIncentives'
import { LiquidLockersCard } from '../PageHome/components/EarnCards'
import { ChartGaugeMovers } from './ChartGaugeMovers'
import { ChartLocks } from './ChartLocks'
import { ChartVeCrvHolders } from './ChartVeCrvHolders'
import { ChartVeCrvRewards } from './ChartVeCrvRewards'
import { ChartWeekFees } from './ChartWeekFees'
import { DaoCards, DaoHeadline } from './DaoIntro'
import { HoldersTable } from './HoldersTable'

const { Spacing } = SizesAndSpaces

/** Analytics › DAO: what veCRV pays, who holds it and how locks move. Reads the Governance data, changes none of it. */
export const PageDao = () => (
  <Grid
    container
    spacing={Spacing.md}
    columns={{ mobile: 6, desktop: 12 }}
    sx={{ marginInline: Spacing.md, marginBlock: Spacing.md }}
    data-testid="analytics-dao"
  >
    <Grid size={{ mobile: 6, desktop: 12 }}>
      <Stack sx={{ gap: Spacing.lg }}>
        <DaoHeadline />
        <DaoCards />
      </Stack>
    </Grid>
    <Grid size={{ mobile: 6, desktop: 12 }}>
      <ChartVeCrvRewards />
    </Grid>
    <Grid size={{ mobile: 6, desktop: 12 }}>
      <ChartWeekFees />
    </Grid>
    {/* Bribes and liquid lockers are the other half of what veCRV earns, so they sit with the fees */}
    <Grid size={6}>
      <ChartVoteIncentives />
    </Grid>
    <Grid size={6}>
      <LiquidLockersCard />
    </Grid>
    <Grid size={6}>
      <ChartVeCrvHolders />
    </Grid>
    <Grid size={6}>
      <ChartLocks />
    </Grid>
    <Grid size={{ mobile: 6, desktop: 12 }}>
      <ChartGaugeMovers />
    </Grid>
    <Grid size={{ mobile: 6, desktop: 12 }}>
      <HoldersTable />
    </Grid>
  </Grid>
)
