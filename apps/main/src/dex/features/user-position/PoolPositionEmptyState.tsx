import { EMPTY_POOL_POSITION_CARD } from '@evm-ui/shared/ui/position-card-states'
import { useRequireEvmWalletProps } from '@evm-ui/shared/ui/useRequireEvmWalletProps'
import type { Decimal } from '@primitives/decimal.utils'
import { EmptyStateCard } from '@ui/components/EmptyStateCard'
import { ErrorMessage } from '@ui/features/errors/ErrorMessage'
import type { QueryProp } from '@ui/features/queries/util'
import { CenteredEmptyState } from '@ui/features/tables/CenteredEmptyState'
import { t } from '@ui/lib/i18n'
import { usePoolContext } from '../pool-context'

export const PoolPositionEmptyState = ({ balance }: { balance: QueryProp<Decimal> }) => {
  const { userAddress } = usePoolContext()
  const emptyCardProps = useRequireEvmWalletProps({ ...EMPTY_POOL_POSITION_CARD, isLoading: balance.data == null })

  return (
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
