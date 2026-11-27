import { sumBy } from 'lodash'
import { getAddress } from 'viem'
import { useMarketContext } from '@/llamalend/features/market-context'
import { useLlammaEvents } from '@/llamalend/queries/llamma-events.query'
import type { Chain } from '@curvefi/prices-api'
import type { LlammaEvent } from '@curvefi/prices-api/llamma'
import { evmAddressDisplay } from '@evm-ui/utils'
import { scanTxPath } from '@legacy-ui/utils'
import { maybe, notFalsy } from '@primitives/objects.utils'
import type { IconToken } from '@ui/components/TokenIcon'
import { combineQueries } from '@ui/features/queries/combine'
import { loadingQ } from '@ui/features/queries/util'
import { useActivityTable } from '@ui/features/tables/activity-table/hooks/useActivityTable'
import { useActivityVisibility } from '@ui/features/tables/activity-table/hooks/useActivityVisibility'
import { useManualPagination } from '@ui/features/tables/activity-table/hooks/useManualPagination'
import type { ActivityRow, ActivityTokenDelta } from '@ui/features/tables/activity-table/types'
import { DEFAULT_PAGE_SIZE, getPageCount } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'
import type { MarketBorrowActivityProps } from '../types'

export type MarketBorrowEventRow = LlammaEvent & {
  chainId: number
  blockchainId: Chain
  collateralToken: IconToken | undefined
  borrowToken: IconToken | undefined
}

const getDeltas = (event: MarketBorrowEventRow): ActivityTokenDelta[] => {
  if (event.type === 'deposit') {
    const { amount, amountUsd } = event.deposit
    return notFalsy(!!amount && { label: t`Collateral`, token: event.collateralToken, amount, amountUsd })
  }

  const { amountCollateral, amountCollateralUsd, amountBorrowed, amountBorrowedUsd } = event.withdrawal
  return notFalsy(
    !!amountCollateral && {
      label: t`Collateral`,
      token: event.collateralToken,
      amount: -amountCollateral,
      amountUsd: maybe(amountCollateralUsd, x => -x) ?? null,
    },
    !!amountBorrowed && {
      label: t`Borrowed`,
      token: event.borrowToken,
      amount: -amountBorrowed,
      amountUsd: maybe(amountBorrowedUsd, x => -x) ?? null,
    },
  )
}

export const toActivityRow = (event: MarketBorrowEventRow): ActivityRow => {
  const { chainId, blockchainId, txHash, timestamp, provider: address, type } = event
  const deltas = getDeltas(event)
  const valueUsd =
    deltas.length && deltas.every(({ amountUsd }) => amountUsd != null)
      ? sumBy(deltas, ({ amountUsd }) => Math.abs(amountUsd ?? 0))
      : null

  return {
    chainId,
    blockchainId,
    txHash,
    timestamp,
    address,
    action: type === 'deposit' ? { label: t`Deposit` } : { label: t`Withdraw` },
    valueUsd: type === 'deposit' ? valueUsd : (maybe(valueUsd, x => -x) ?? null),
    deltas,
  }
}

export const useMarketActivityBorrowEventsTable = ({
  chainId,
  blockchainId,
  collateralToken,
  borrowToken,
  ammAddress: llamma,
  endpoint,
}: MarketBorrowActivityProps) => {
  const { userAddress } = useMarketContext()
  const columnVisibility = useActivityVisibility({ hasValue: true })
  const { pagination, onPaginationChange, apiPage: page } = useManualPagination()

  const eventsQuery = useLlammaEvents({ blockchainId, llamma, endpoint, page, perPage: DEFAULT_PAGE_SIZE })

  const query = combineQueries([eventsQuery, loadingQ(llamma)], ({ events }) =>
    events.map(event => toActivityRow({ ...event, chainId, blockchainId, collateralToken, borrowToken })),
  )

  return {
    table: useActivityTable({
      meta: { addressDisplay: { ...evmAddressDisplay, formatAddress: getAddress, scanTxPath }, userAddress },
      query,
      state: { columnVisibility, pagination },
      manualPagination: true,
      pageCount: getPageCount(eventsQuery.data?.count, DEFAULT_PAGE_SIZE),
      onPaginationChange,
    }),
    emptyState: { title: t`No activity data found.` },
    errorState: { title: t`Could not load activity data.` },
  }
}
