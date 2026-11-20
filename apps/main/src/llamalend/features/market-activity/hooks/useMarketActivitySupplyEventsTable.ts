import { useMarketSupplyEvents } from '@/llamalend/queries/market/market-supply-events.query'
import type { VaultEvent } from '@curvefi/prices-api/llamalend'
import { ACTIVITY_COLUMNS } from '@evm-ui/features/activity-table/columns/columns.definitions'
import { useActivityVisibility } from '@evm-ui/features/activity-table/hooks/useActivityVisibility'
import { useManualPagination } from '@evm-ui/features/activity-table/hooks/useManualPagination'
import type { ActivityRow } from '@evm-ui/features/activity-table/types'
import { SWAP_BREAKDOWN_CUTOFF } from '@evm-ui/features/activity-table/utils'
import { mapQuery } from '@ui/features/queries/util'
import { DEFAULT_PAGE_SIZE, getPageCount, useCurveTable } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'
import type { MarketSupplyActivityProps } from '../types'

const SUPPLY_BREAKDOWN_CUTOFF = SWAP_BREAKDOWN_CUTOFF // Almost all supply events have 2 deltas, so we can use the same cutoff as swaps.

export type MarketSupplyEventRow = VaultEvent & MarketSupplyActivityProps

export const toActivityRow = ({
  chainId,
  blockchainId,
  txHash,
  timestamp,
  provider: address,
  deposit,
  withdrawal,
  borrowToken,
  vaultToken,
}: MarketSupplyEventRow): ActivityRow => {
  const amounts = deposit ?? withdrawal
  const assetSign = deposit ? -1 : 1
  const action: ActivityRow['action'] = deposit
    ? { label: t`Deposit`, color: 'success' }
    : withdrawal
      ? { label: t`Withdrawal`, color: 'error' }
      : { label: '' }

  return {
    chainId,
    blockchainId,
    txHash,
    timestamp,
    address,
    action,
    valueUsd: null,
    breakdownCutoff: SUPPLY_BREAKDOWN_CUTOFF,
    deltas: amounts
      ? [
          { label: t`Assets`, token: borrowToken, amount: assetSign * amounts.assets },
          { label: t`Shares`, token: vaultToken, amount: -assetSign * amounts.shares },
        ]
      : [],
  }
}

export const useMarketActivitySupplyEventsTable = ({
  chainId,
  blockchainId,
  borrowToken,
  vaultToken,
}: MarketSupplyActivityProps) => {
  const columnVisibility = useActivityVisibility({ hasValue: false })
  const { pagination, onPaginationChange, apiPage: page } = useManualPagination()
  const eventsQuery = useMarketSupplyEvents({
    blockchainId,
    contractAddress: vaultToken?.address,
    page,
    perPage: DEFAULT_PAGE_SIZE,
  })
  const query = mapQuery(eventsQuery, ({ events }) =>
    events.map(event => toActivityRow({ ...event, chainId, blockchainId, borrowToken, vaultToken })),
  )

  return {
    table: useCurveTable({
      query,
      columns: ACTIVITY_COLUMNS,
      state: { columnVisibility, pagination },
      manualPagination: true,
      pageCount: getPageCount(eventsQuery.data?.count, DEFAULT_PAGE_SIZE),
      onPaginationChange,
    }),
    emptyState: { title: t`No activity data found.` },
    errorState: { title: t`Could not load activity data.` },
  }
}
