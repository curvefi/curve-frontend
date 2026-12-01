import { getAddress } from 'viem'
import { evmAddressDisplay } from '@evm-ui/utils'
import { BlockchainIds } from '@evm-ui/utils/network'
import { scanTxPath } from '@legacy-ui/utils'
import { notFalsy } from '@primitives/objects.utils'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'
import { ActivityColumnId } from '@ui/features/tables/activity-table/columns/columns.enum'
import { useActivityTable } from '@ui/features/tables/activity-table/hooks/useActivityTable'
import { useActivityVisibility } from '@ui/features/tables/activity-table/hooks/useActivityVisibility'
import type { ActivityRow, ActivityTokenDelta } from '@ui/features/tables/activity-table/types'
import { DEFAULT_PAGE_SIZE } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'
import type { ParsedUserBorrowEvent } from './useUserBorrowEvents'

const toActivityRow = ({
  chainId,
  txHash,
  timestamp,
  user: address,
  type,
  collateralToken,
  collateralChange,
  collateralChangeUsd,
  borrowToken,
  loanChange,
  loanChangeUsd,
}: ParsedUserBorrowEvent): ActivityRow | undefined => {
  const blockchainId = BlockchainIds[chainId]
  if (!blockchainId) return

  // Don't use maybe because the changes can be `null` or `0` as well.
  const collateral: ActivityTokenDelta | undefined = collateralChange
    ? { label: t`Collateral`, token: collateralToken, amount: collateralChange, amountUsd: collateralChangeUsd ?? null }
    : undefined
  const debt: ActivityTokenDelta | undefined = loanChange
    ? {
        label: t`Debt`,
        token: borrowToken,
        amount: loanChange,
        amountUsd: loanChangeUsd ?? null,
        amountColor: loanChange > 0 ? 'error' : 'success',
      }
    : undefined

  return {
    chainId,
    blockchainId,
    txHash,
    timestamp,
    address,
    action: { label: type },
    // Fall back to collateral only when debt is unchanged so pending debt prices still show as processing.
    valueUsd: (debt ?? collateral)?.amountUsd,
    deltas: notFalsy(collateral, debt),
  }
}

export const useUserBorrowActivityTable = (eventsQuery: QueryProp<ParsedUserBorrowEvent[]>) => {
  const query = mapQuery(eventsQuery, events =>
    events.flatMap(event => notFalsy(toActivityRow(event))).toSorted((a, b) => b.timestamp - a.timestamp),
  )
  const columnVisibility = useActivityVisibility(
    { hasValue: true },
    {
      desktop: { [ActivityColumnId.Address]: false },
      mobile: { [ActivityColumnId.Value]: false, [ActivityColumnId.Amount]: true },
    },
  )

  return {
    table: useActivityTable({
      meta: { addressDisplay: { ...evmAddressDisplay, formatAddress: getAddress, scanTxPath } },
      query,
      state: { columnVisibility },
      initialState: { pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE } },
    }),
    emptyState: { title: t`No events found` },
    errorState: { title: t`Could not load events` },
  }
}
