import { EmptyStateEvmCard } from '@evm-ui/shared/ui/EmptyStateEvmCard'
import { EvmErrorMessage } from '@evm-ui/shared/ui/EvmErrorMessage'
import { DISCONNECTED_POSITION_CARD, EMPTY_POOL_POSITION_CARD } from '@evm-ui/shared/ui/position-card-states'
import Stack from '@mui/material/Stack'
import { EmptyStateCard } from '@ui/components/EmptyStateCard'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { PoolPositionDetails } from '@ui/features/pools/position-details/PoolPositionDetails'
import { CenteredEmptyState } from '@ui/features/tables/CenteredEmptyState'
import { t } from '@ui/lib/i18n'
import { usePoolContext } from '../pool-context'
import { usePoolPositionDetails } from './hooks/usePoolPositionDetails'

const PositionTab = () => {
  const pool = usePoolContext()
  const details = usePoolPositionDetails(pool)
  const balance = details.metrics.lpTokenTotal

  if (pool.userAddress && details.hasPosition)
    return (
      <Stack sx={{ backgroundColor: t => t.design.Layer[1].Fill }}>
        <PoolPositionDetails blockchainId={pool.blockchainId} {...details} />
      </Stack>
    )

  return (
    <CenteredEmptyState>
      {!pool.userAddress ? (
        <EmptyStateEvmCard {...DISCONNECTED_POSITION_CARD} />
      ) : balance.error && balance.data == null ? (
        <EvmErrorMessage
          title={t`Could not load your position`}
          subtitle={balance.error.message}
          error={balance.error}
          size="sm"
        />
      ) : (
        <EmptyStateCard {...EMPTY_POOL_POSITION_CARD} isLoading={balance.data == null} />
      )}
    </CenteredEmptyState>
  )
}

const menu = [
  { value: 'position', label: t`Your position`, component: PositionTab },
  // There'll be a (user) activity tab here in the future (as per Figma)
]

export const UserPosition = () => (
  <Stack>
    <Tabs menu={menu} />
  </Stack>
)
