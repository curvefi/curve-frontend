import { getAddress, isAddressEqual } from 'viem'
import { useMarketContext } from '@/llamalend/features/market-context'
import { useMarketCollateralEvents } from '@/llamalend/queries/market/market-collateral-events.query'
import { type MarketCollateralEvent, MAX_MARKET_COLLATERAL_EVENTS_PAGE_SIZE } from '@curvefi/prices-api/lending'
import { evmAddressDisplay } from '@evm-ui/utils'
import { scanTxPath } from '@legacy-ui/utils'
import { notFalsy } from '@primitives/objects.utils'
import { loadingQ, mapQuery } from '@ui/features/queries/util'
import { useActivityTable } from '@ui/features/tables/activity-table/hooks/useActivityTable'
import { useActivityVisibility } from '@ui/features/tables/activity-table/hooks/useActivityVisibility'
import { useManualPagination } from '@ui/features/tables/activity-table/hooks/useManualPagination'
import type { ActivityRow, ActivityTokenDelta } from '@ui/features/tables/activity-table/types'
import { getChangeColor } from '@ui/features/tables/activity-table/utils'
import { getPageCount } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'
import type { MarketBorrowActivityProps } from '../types'

const PAGE_SIZE = MAX_MARKET_COLLATERAL_EVENTS_PAGE_SIZE

type MarketBorrowEventRow = MarketCollateralEvent & Pick<MarketBorrowActivityProps, 'collateralToken' | 'borrowToken'>

const getAction = ({
  type,
  user,
  loanChange,
  leverage,
  liquidation,
  isInSoftLiquidation,
}: MarketCollateralEvent): ActivityRow['action'] => {
  const isSelfLiquidation = liquidation && isAddressEqual(user, liquidation.liquidator)
  if (type === 'Repay' && liquidation) {
    return {
      label: isSelfLiquidation ? t`Close position` : t`Liquidation`,
      ...(!isSelfLiquidation && { color: 'error' }),
    }
  }

  switch (type) {
    case 'Borrow':
      if ((loanChange ?? 0) === 0) return { label: t`Add collateral` }
      return { label: leverage ? t`Leverage` : t`Borrow` }
    case 'RemoveCollateral':
      return { label: t`Remove collateral` }
    case 'Repay':
      return isInSoftLiquidation ? { label: t`Increase buffer` } : { label: leverage ? t`Deleverage` : t`Repay` }
  }
}

export const toActivityRow = (event: MarketBorrowEventRow): ActivityRow => {
  const {
    txHash,
    timestamp,
    user: address,
    collateralToken,
    collateralChange,
    collateralChangeUsd,
    borrowToken,
    loanChange,
    loanChangeUsd,
  } = event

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
        amountColor: getChangeColor(loanChange, 'error', 'success'),
      }
    : undefined
  const action = getAction(event)

  return {
    txHash,
    timestamp,
    address,
    action,
    valueUsd: (debt ?? collateral)?.amountUsd,
    deltas: notFalsy(collateral, debt),
  }
}

export const useMarketActivityBorrowEventsTable = ({
  chainId,
  blockchainId,
  collateralToken,
  borrowToken,
  endpoint,
}: MarketBorrowActivityProps) => {
  const { controllerAddress, userAddress } = useMarketContext()
  const columnVisibility = useActivityVisibility({ hasValue: true })
  const { pagination, onPaginationChange, apiPage: page } = useManualPagination(PAGE_SIZE)
  const eventsQuery = useMarketCollateralEvents({
    blockchainId,
    controller: loadingQ(controllerAddress),
    endpoint,
    page,
    perPage: PAGE_SIZE,
  })
  const query = mapQuery(eventsQuery, ({ events }) =>
    events.map(event => toActivityRow({ ...event, collateralToken, borrowToken })),
  )

  return {
    table: useActivityTable({
      meta: {
        chainId,
        blockchainId,
        addressDisplay: { ...evmAddressDisplay, formatAddress: getAddress, scanTxPath },
        userAddress,
      },
      query,
      state: { columnVisibility, pagination },
      manualPagination: true,
      pageCount: getPageCount(eventsQuery.data?.count, PAGE_SIZE),
      onPaginationChange,
    }),
    emptyState: { title: t`No activity data found.` },
    errorState: { title: t`Could not load activity data.` },
  }
}
