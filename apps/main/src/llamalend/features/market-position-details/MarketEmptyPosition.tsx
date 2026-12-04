import { useMarketContext } from '@/llamalend/features/market-context'
import { EmptyStateEvmCard } from '@evm-ui/shared/ui/EmptyStateEvmCard'
import { DISCONNECTED_POSITION_CARD, EMPTY_MARKET_POSITION_CARD } from '@evm-ui/shared/ui/position-card-states'
import type { MarketRateType } from '@evm-ui/types/market'
import { EmptyStateCard } from '@ui/components/EmptyStateCard'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import { CenteredEmptyState } from '@ui/features/tables/CenteredEmptyState'

type MarketEmptyPositionProps = { type: MarketRateType; isLoading: boolean }

export const MarketEmptyPosition = ({ type, isLoading }: MarketEmptyPositionProps) => {
  const { userAddress } = useMarketContext()

  return (
    <CenteredEmptyState>
      <WithSkeleton loading={isLoading} category="content.fullWidth">
        {userAddress ? (
          <EmptyStateCard {...EMPTY_MARKET_POSITION_CARD} testId={`no-position-${type.toLowerCase()}`} />
        ) : (
          <EmptyStateEvmCard {...DISCONNECTED_POSITION_CARD} />
        )}
      </WithSkeleton>
    </CenteredEmptyState>
  )
}
