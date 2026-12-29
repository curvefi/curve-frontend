import { useState } from 'react'
import type { Chain } from '@curvefi/prices-api'
import type { PoolActivityEvent, PoolLiquidityEventType, V2PoolDetails } from '@curvefi/prices-api/pools'
import type { Address } from '@primitives/address.utils'
import { maybe, notFalsy, recordEntries } from '@primitives/objects.utils'
import { usePoolActivityQuery } from '@ui/features/pools/queries/pool-activity.query'
import { mapQuery } from '@ui/features/queries/util'
import { useActivityTable } from '@ui/features/tables/activity-table/hooks/useActivityTable'
import { useActivityVisibility } from '@ui/features/tables/activity-table/hooks/useActivityVisibility'
import { useManualPagination } from '@ui/features/tables/activity-table/hooks/useManualPagination'
import type { ActivityDisplay, ActivityRow } from '@ui/features/tables/activity-table/types'
import { getSwapDeltas } from '@ui/features/tables/activity-table/utils'
import { getPageCount } from '@ui/features/tables/data-table.utils'
import { ArrowsHorizontalIcon } from '@ui/icons/ArrowsHorizontalIcon'
import { CardStackPlusIcon } from '@ui/icons/CardStackPlusIcon'
import { t } from '@ui/lib/i18n'

type PoolTokens = V2PoolDetails['coins']
type LiquidityAction = { label: string; deltaLabel: string; sign: 1 | -1 }

const POOL_ACTIVITY_KINDS = {
  trade: { label: t`Swaps`, icon: ArrowsHorizontalIcon },
  liquidity: { label: t`Liquidity`, icon: CardStackPlusIcon },
}

const REMOVE_LIQUIDITY: LiquidityAction = { label: t`Remove liquidity`, deltaLabel: t`Remove`, sign: -1 }
const LIQUIDITY_ACTIONS: Record<PoolLiquidityEventType, LiquidityAction> = {
  AddLiquidity: { label: t`Add liquidity`, deltaLabel: t`Add`, sign: 1 },
  RemoveLiquidity: REMOVE_LIQUIDITY,
  RemoveLiquidityOne: REMOVE_LIQUIDITY,
  RemoveLiquidityImbalance: REMOVE_LIQUIDITY,
}

export const toActivityRow = (
  { txHash, time: timestamp, amountUsd, eventData }: PoolActivityEvent,
  poolTokens: PoolTokens,
): ActivityRow => {
  switch (eventData.kind) {
    case 'trade': {
      // On metapools the same event index can refer to an LP token or an underlying coin.
      const { buyer, tokenSold, tokensSold, tokensSoldUsd, tokenBought, tokensBought, tokensBoughtUsd } = eventData
      return {
        txHash,
        timestamp,
        address: buyer,
        action: { label: t`Swap` },
        valueUsd: maybe(tokensBoughtUsd, Math.abs) ?? null, // The API returns a midpoint value for 'valueUsd', but that doesn't make sense.
        deltas: getSwapDeltas(
          { token: tokenSold, amount: tokensSold, amountUsd: maybe(tokensSoldUsd, x => -x) ?? null },
          { token: tokenBought, amount: tokensBought, amountUsd: tokensBoughtUsd ?? null },
        ),
      }
    }
    case 'liquidity': {
      const { provider, liquidityEventType, tokenAmounts } = eventData
      const row = { txHash, timestamp, address: provider, valueUsd: amountUsd }
      if (liquidityEventType === null) return { ...row, action: { label: t`Liquidity` }, deltas: [] }

      const { label, deltaLabel, sign } = LIQUIDITY_ACTIONS[liquidityEventType]
      const deltas = (tokenAmounts ?? [])
        .map((amount, index) => ({
          label: deltaLabel,
          token: poolTokens.find(token => token.poolIndex === index),
          amount: sign * amount,
        }))
        .filter(({ amount }) => amount !== 0)

      return { ...row, action: { label }, deltas }
    }
  }
}

export const usePoolActivity = (
  {
    chainId,
    blockchainId,
    poolAddress,
    poolTokens,
    addressDisplay,
    userAddress,
  }: {
    chainId: number
    blockchainId: Chain | undefined
    poolAddress: Address
    poolTokens: PoolTokens | undefined
    addressDisplay: ActivityDisplay
    userAddress?: Address
  },
  enabled = true,
) => {
  const { pagination, onPaginationChange, apiPage } = useManualPagination()
  const [kind, setKind] = useState<keyof typeof POOL_ACTIVITY_KINDS>()
  const columnVisibility = useActivityVisibility({ hasValue: true })
  const activity = usePoolActivityQuery(
    { blockchainId, poolAddress, page: apiPage, perPage: pagination.pageSize, kinds: notFalsy(kind) },
    enabled && poolTokens != null,
  )

  const table = useActivityTable({
    meta: { chainId, blockchainId, addressDisplay, userAddress },
    query: mapQuery(activity, ({ events }) =>
      maybe(poolTokens, tokens => events.map(event => toActivityRow(event, tokens))),
    ),
    state: { columnVisibility, pagination },
    manualPagination: true,
    pageCount: getPageCount(activity.data?.count, pagination.pageSize),
    onPaginationChange,
  })

  const chips = recordEntries(POOL_ACTIVITY_KINDS).map(([id, config]) => ({
    id,
    ...config,
    selected: id === kind,
    toggle: () => {
      setKind(prev => (prev === id ? undefined : id))
      table.setPageIndex(0)
    },
  }))

  return { table, filters: { chips } }
}
