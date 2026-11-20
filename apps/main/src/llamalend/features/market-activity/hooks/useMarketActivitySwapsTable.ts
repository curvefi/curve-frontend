import { isAddressEqual } from 'viem'
import { useLlammaTrades } from '@/llamalend/queries/llamma-trades.query'
import type { Chain } from '@curvefi/prices-api'
import type { LlammaTrade } from '@curvefi/prices-api/llamma'
import { ACTIVITY_COLUMNS } from '@evm-ui/features/activity-table/columns/columns.definitions'
import { useActivityVisibility } from '@evm-ui/features/activity-table/hooks/useActivityVisibility'
import { useManualPagination } from '@evm-ui/features/activity-table/hooks/useManualPagination'
import type { ActivityRow } from '@evm-ui/features/activity-table/types'
import { getSwapDeltas, SWAP_BREAKDOWN_CUTOFF } from '@evm-ui/features/activity-table/utils'
import type { Token } from '@primitives/address.utils'
import { maybe } from '@primitives/objects.utils'
import type { IconToken } from '@ui/components/TokenIcon'
import { mapQuery, q } from '@ui/features/queries/util'
import { DEFAULT_PAGE_SIZE, getPageCount, useCurveTable } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'
import type { MarketBorrowActivityProps } from '../types'

export type MarketSwapRow = Omit<LlammaTrade, 'tokenBought' | 'tokenSold'> & {
  chainId: number
  blockchainId: Chain
  tokenBought: IconToken
  tokenSold: IconToken
}

export const toActivityRow = ({
  chainId,
  blockchainId,
  txHash,
  timestamp,
  buyer: address,
  amountSold,
  tokenSold,
  amountBought,
  tokenBought,
}: MarketSwapRow): ActivityRow => ({
  chainId,
  blockchainId,
  txHash,
  timestamp,
  address,
  action: { label: t`Swap` },
  breakdownCutoff: SWAP_BREAKDOWN_CUTOFF,
  valueUsd: null,
  deltas: getSwapDeltas({ token: tokenSold, amount: amountSold }, { token: tokenBought, amount: amountBought }),
})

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
        toActivityRow({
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
