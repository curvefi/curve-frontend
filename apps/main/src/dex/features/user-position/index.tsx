import { EMPTY_POOL_POSITION_CARD } from '@evm-ui/shared/ui/position-card-states'
import { useRequireEvmWalletProps } from '@evm-ui/shared/ui/useRequireEvmWalletProps'
import Stack from '@mui/material/Stack'
import { EmptyStateCard } from '@ui/components/EmptyStateCard'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { ErrorMessage } from '@ui/features/errors/ErrorMessage'
import { PoolPositionDetails } from '@ui/features/pools/position-details/PoolPositionDetails'
import { CenteredEmptyState } from '@ui/features/tables/CenteredEmptyState'
import { t } from '@ui/lib/i18n'
import { usePoolContext } from '../pool-context'
import { usePoolPositionDetails } from './hooks/usePoolPositionDetails'

const PositionTab = () => {
  const { blockchainId, userAddress } = usePoolContext()
  const details = usePoolPositionDetails()
  const balance = details.metrics.lpTokenTotal
  const emptyCardProps = useRequireEvmWalletProps({ ...EMPTY_POOL_POSITION_CARD, isLoading: balance.data == null })

  return details.hasPosition ? (
    <PoolPositionDetails blockchainId={blockchainId} {...details} />
  ) : (
    <CenteredEmptyState>
      {balance.error && balance.data == null ? (
        <ErrorMessage
          userAddress={userAddress}
          title={t`Could not load your position`}
          subtitle={balance.error.message}
          error={balance.error}
          size="sm"
        />
      ) : (
        <EmptyStateCard {...emptyCardProps} />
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
