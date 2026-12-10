import type { ReactNode } from 'react'
import type { Address } from '@primitives/address.utils'
import type { AllOrNone } from '@primitives/objects.utils'
import { EmptyStateCard, type EmptyStateCardProps } from '@ui/components/EmptyStateCard'
import type { ConnectionProps } from '@ui/features/connect-wallet/ConnectWalletButton'
import { ErrorMessage } from '@ui/features/errors/ErrorMessage'
import type { QueryProp } from '@ui/features/queries/util'
import { CenteredEmptyState } from '@ui/features/tables/CenteredEmptyState'
import { t } from '@ui/lib/i18n'

export type PositionWallet = { address: Address | undefined } & AllOrNone<ConnectionProps>

export const PositionState = ({
  hasPosition: { data: hasPosition, isLoading, error },
  wallet: { address, ...connection },
  emptyTitle = t`No active positions`,
  emptyDescription,
  emptyState,
  onReload,
  children,
}: {
  hasPosition: QueryProp<boolean>
  wallet: PositionWallet
  emptyTitle?: string
  emptyDescription: string
  emptyState?: EmptyStateCardProps | false
  onReload?: () => Promise<unknown> | void
  children: ReactNode
}) =>
  address && hasPosition ? (
    children
  ) : (
    <CenteredEmptyState>
      {address ? (
        error ? (
          <ErrorMessage
            userAddress={address}
            title={t`Could not load your position`}
            subtitle={error.message}
            error={error}
            refreshData={onReload}
            size="sm"
          />
        ) : (
          <EmptyStateCard
            title={hasPosition === false ? emptyTitle : t`Position unavailable`}
            description={hasPosition === false ? emptyDescription : undefined}
            size="sm"
            direction="horizontal"
            isLoading={isLoading}
            {...emptyState}
          />
        )
      ) : (
        <EmptyStateCard
          title={t`Disconnected`}
          description={t`Please connect your wallet to view your positions.`}
          size="sm"
          direction="horizontal"
          testId="no-position-disconnected"
          {...connection}
          button={connection.connect && { type: 'connect-wallet' }}
        />
      )}
    </CenteredEmptyState>
  )
