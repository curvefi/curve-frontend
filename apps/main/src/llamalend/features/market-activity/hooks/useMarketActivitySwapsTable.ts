import { isAddressEqual } from 'viem'
import { useLlammaTrades } from '@/llamalend/queries/llamma-trades.query'
import { ACTIVITY_COLUMNS } from '@evm-ui/features/activity-table/columns/columns.definitions'
import { useActivityVisibility } from '@evm-ui/features/activity-table/hooks/useActivityVisibility'
import { useManualPagination } from '@evm-ui/features/activity-table/hooks/useManualPagination'
import type { Token } from '@primitives/address.utils'
import { maybe } from '@primitives/objects.utils'
import { mapQuery, q } from '@ui/features/queries/util'
import { DEFAULT_PAGE_SIZE, getPageCount, useCurveTable } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'
import type { MarketBorrowActivityProps } from '../types'
import { toMarketActivitySwapRow } from '../utils'

export const useMarketActivitySwapsTable = ({
  chainId,
  blockchainId,
  collateralToken,
  borrowToken,
  ammAddress,
  endpoint,
}: MarketBorrowActivityProps) => {
  const columnVisibility = useActivityVisibility({ hasValue: false })
  const { pagination, onPaginationChange, apiPage } = useManualPagination()

  const tradesQuery = useLlammaTrades({
    blockchainId,
    llamma: ammAddress,
    endpoint,
    page: apiPage,
    perPage: DEFAULT_PAGE_SIZE,
  })

  /** The market tokens carry the coins of LP tokens, which the prices API doesn't return */
  const withMarketLpCoins = (token: Token) => ({
    ...token,
    lpCoins: [collateralToken, borrowToken].find(
      marketToken => marketToken && isAddressEqual(marketToken.address, token.address),
    )?.lpCoins,
  })

  const pageCount = getPageCount(tradesQuery.data?.count, DEFAULT_PAGE_SIZE)

  const activityQuery = mapQuery(tradesQuery, ({ trades }) =>
    maybe(blockchainId, blockchainId =>
      trades.map(trade =>
        toMarketActivitySwapRow({
          ...trade,
          chainId,
          blockchainId,
          tokenBought: withMarketLpCoins(trade.tokenBought),
          tokenSold: withMarketLpCoins(trade.tokenSold),
        }),
      ),
    ),
  )

  const table = useCurveTable({
    query: q({
      data: activityQuery.data,
      isLoading: activityQuery.isLoading || !ammAddress,
      error: ammAddress ? activityQuery.error : null,
    }),
    columns: ACTIVITY_COLUMNS,
    state: { columnVisibility, pagination },
    manualPagination: true,
    pageCount,
    onPaginationChange,
  })

  return { table, emptyState: { title: t`No swap data found.` }, errorState: { title: t`Could not load swap data.` } }
}
