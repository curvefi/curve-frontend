import { usePoolContext } from '@/dex/features/pool-context'
import { getPricesApiBlockchainId } from '@curvefi/prices-api'
import type { PoolLiquidityEvent } from '@curvefi/prices-api/pools'
import { useCurve } from '@evm-ui/features/connect-wallet'
import { evmAddressDisplay } from '@evm-ui/utils'
import type { Token } from '@primitives/address.utils'
import { usePoolLiquidityEvents } from '@ui/features/pools/queries/pool-liquidity.query'
import { useCombinedQueries } from '@ui/features/queries/combine'
import { loadingQ } from '@ui/features/queries/util'
import { useActivityTable } from '@ui/features/tables/activity-table/hooks/useActivityTable'
import { useActivityVisibility } from '@ui/features/tables/activity-table/hooks/useActivityVisibility'
import { useManualPagination } from '@ui/features/tables/activity-table/hooks/useManualPagination'
import type { ActivityRow } from '@ui/features/tables/activity-table/types'
import { DEFAULT_PAGE_SIZE, getPageCount } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'

export type PoolLiquidityRow = PoolLiquidityEvent & { poolTokens: Token[] }

const REMOVE_LABEL = t`Remove liquidity`
const REMOVE_DELTA_LABEL = t`Remove`

const EVENT_LABELS: Record<PoolLiquidityEvent['eventType'], string> = {
  AddLiquidity: t`Add liquidity`,
  RemoveLiquidity: REMOVE_LABEL,
  RemoveLiquidityOne: REMOVE_LABEL,
  RemoveLiquidityImbalance: REMOVE_LABEL,
}
const EVENT_LABELS_DELTA: Record<PoolLiquidityEvent['eventType'], string> = {
  AddLiquidity: t`Add`,
  RemoveLiquidity: REMOVE_DELTA_LABEL,
  RemoveLiquidityOne: REMOVE_DELTA_LABEL,
  RemoveLiquidityImbalance: REMOVE_DELTA_LABEL,
}
const FLIP_AMOUNT_SIGN: Record<PoolLiquidityEvent['eventType'], boolean> = {
  AddLiquidity: false,
  RemoveLiquidity: true,
  RemoveLiquidityOne: true,
  RemoveLiquidityImbalance: true,
}

export const toActivityRow = ({
  txHash,
  time: timestamp,
  provider: address,
  eventType,
  tokenAmounts,
  poolTokens,
}: PoolLiquidityRow): ActivityRow => ({
  txHash,
  timestamp,
  address,
  action: { label: EVENT_LABELS[eventType] },
  valueUsd: null,
  deltas: tokenAmounts
    .map((amount, index) => ({
      label: EVENT_LABELS_DELTA[eventType],
      token: poolTokens[index],
      amount: FLIP_AMOUNT_SIGN[eventType] ? amount : -amount,
    }))
    .filter(({ amount }) => amount !== 0),
})

/** Create an ActivityTable for pool liquidity events. */
export const usePoolActivityLiquidityTable = () => {
  const { chainId, blockchainId, poolAddress, apiPool, userAddress } = usePoolContext()
  const { isHydrated } = useCurve()
  const network = getPricesApiBlockchainId(blockchainId)
  const { pagination, onPaginationChange, apiPage } = useManualPagination()

  const columnVisibility = useActivityVisibility({ hasValue: false })

  const poolLiquidityEvents = usePoolLiquidityEvents({
    blockchainId: network,
    poolAddress,
    page: apiPage,
    perPage: DEFAULT_PAGE_SIZE,
  })
  const { data: liquidityData } = poolLiquidityEvents

  const pageCount = getPageCount(liquidityData?.count, DEFAULT_PAGE_SIZE)

  const query = useCombinedQueries(
    [poolLiquidityEvents, apiPool, loadingQ(isHydrated || undefined)],
    (liquidityData, { coins: poolTokens }) =>
      liquidityData.events.map(event => toActivityRow({ ...event, poolTokens })),
  )

  const table = useActivityTable({
    meta: { chainId, blockchainId, addressDisplay: evmAddressDisplay, userAddress },
    query,
    state: { columnVisibility, pagination },
    manualPagination: true,
    pageCount,
    onPaginationChange,
  })

  return {
    table,
    emptyState: { title: t`No liquidity data found.` },
    errorState: { title: t`Could not load liquidity data.` },
  }
}
