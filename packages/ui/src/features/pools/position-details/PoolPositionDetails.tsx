import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import { PositionState } from '@ui/features/position/PositionState'
import { mapQuery } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { BalancedWithdrawCard } from './BalancedWithdrawCard'
import { MarketParticipationCard } from './MarketParticipationCard'
import { PoolPositionMetrics } from './PoolPositionMetrics'
import type { PoolPositionDetailsData } from './types'

const { Spacing } = SizesAndSpaces

const CARD_GRID_SIZE = { mobile: 12, desktop: 6 } as const

export const PoolPositionDetails = ({
  blockchainId,
  wallet,
  hasPosition,
  marketParticipation,
  metrics,
  rows,
}: PoolPositionDetailsData) => (
  <PositionState
    hasPosition={mapQuery(metrics.lpTokenTotal, () => hasPosition)}
    wallet={wallet}
    emptyState={{ description: t`Provide liquidity to a pool to see your positions here.` }}
  >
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
  </PositionState>
)
