import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { BalancedWithdrawCard } from './BalancedWithdrawCard'
import { MarketParticipationCard } from './MarketParticipationCard'
import { PoolPositionMetrics } from './PoolPositionMetrics'
import type { PoolPositionDetailsData } from './types'

const { Spacing } = SizesAndSpaces

const CARD_GRID_SIZE = { mobile: 12, desktop: 6 } as const

export const PoolPositionDetails = ({
  blockchainId,
  marketParticipation,
  metrics,
  rows,
}: { blockchainId: string } & PoolPositionDetailsData) => (
  <Stack sx={{ gap: Spacing.md, padding: Spacing.sm, backgroundColor: t => t.design.Layer[1].Fill }}>
    <PoolPositionMetrics {...metrics} />

    <Grid container spacing={Spacing.md}>
      <Grid size={CARD_GRID_SIZE}>
        <MarketParticipationCard marketParticipation={marketParticipation} />
      </Grid>
      <Grid size={CARD_GRID_SIZE}>
        <BalancedWithdrawCard blockchainId={blockchainId} rows={rows} />
      </Grid>
    </Grid>
  </Stack>
)
