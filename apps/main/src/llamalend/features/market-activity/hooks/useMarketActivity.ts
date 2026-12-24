import { useState } from 'react'
import { isAddressEqual } from 'viem'
import { useConnection } from 'wagmi'
import { useMarketContext } from '@/llamalend/features/market-context'
import type { MarketTokensOrEmpty } from '@/llamalend/llama.utils'
import { useMarketActivityQuery } from '@/llamalend/queries/market/market-activity.query'
import { useBadDebtMarkets } from '@/llamalend/queries/market/market-bad-debt.query'
import { useMarketLiquidations7d } from '@/llamalend/queries/market/market-liquidations.query'
import type { MarketActivityEvent } from '@curvefi/prices-api/lending'
import { MarketType } from '@evm-ui/types/market'
import { evmAddressDisplay } from '@evm-ui/utils'
import type { Token } from '@primitives/address.utils'
import { notFalsy } from '@primitives/objects.utils'
import type { IconToken } from '@ui/components/TokenIcon'
import { combineQueries } from '@ui/features/queries/combine'
import { loadingQ, mapQuery, q } from '@ui/features/queries/util'
import { ActivityColumnId } from '@ui/features/tables/activity-table/columns/columns.enum'
import { useActivityTable } from '@ui/features/tables/activity-table/hooks/useActivityTable'
import { useActivityVisibility } from '@ui/features/tables/activity-table/hooks/useActivityVisibility'
import { useManualPagination } from '@ui/features/tables/activity-table/hooks/useManualPagination'
import type { ActivityRow, ActivityTokenDelta } from '@ui/features/tables/activity-table/types'
import { getChangeColor, getSwapDeltas } from '@ui/features/tables/activity-table/utils'
import { getPageCount } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'

type MarketActivityKind = MarketActivityEvent['eventData']['kind']

const MARKET_ACTIVITY_KINDS: Record<MarketActivityKind, string> = {
  llamma_trade: t`Conversions`,
  vault_event: t`Lending`,
  collateral_event: t`Borrowing`,
}

const AVAILABLE_KINDS: Record<MarketType, MarketActivityKind[]> = {
  [MarketType.Lend]: ['llamma_trade', 'vault_event', 'collateral_event'],
  [MarketType.Mint]: ['llamma_trade', 'collateral_event'],
}

type ActivityTokens = MarketTokensOrEmpty & { vaultToken?: IconToken }
type BaseRow = Omit<ActivityRow, 'action' | 'deltas'>
type SwapEvent = Extract<MarketActivityEvent['eventData'], { kind: 'llamma_trade' }>
type VaultEvent = Extract<MarketActivityEvent['eventData'], { kind: 'vault_event' }>
type CollateralEvent = Extract<MarketActivityEvent['eventData'], { kind: 'collateral_event' }>

const toSwapRow = (
  row: BaseRow,
  { tokenSold, amountSold, tokenBought, amountBought }: SwapEvent,
  { collateralToken, borrowToken }: ActivityTokens,
): ActivityRow => {
  // The market tokens carry the underlying coins of LP tokens.
  const withMarketLpCoins = (token: Token) => ({
    ...token,
    lpCoins: [collateralToken, borrowToken].find(
      marketToken => marketToken && isAddressEqual(marketToken.address, token.address),
    )?.lpCoins,
  })

  return {
    ...row,
    action: { label: t`Conversion` },
    deltas: getSwapDeltas(
      { token: withMarketLpCoins(tokenSold), amount: amountSold },
      { token: withMarketLpCoins(tokenBought), amount: amountBought },
    ),
  }
}

const toVaultRow = (
  row: BaseRow,
  { provider, deposit, withdrawal }: VaultEvent,
  { borrowToken, vaultToken }: ActivityTokens,
): ActivityRow => {
  const amounts = deposit ?? withdrawal
  if (!amounts) return { ...row, address: provider, action: { label: t`Vault` }, deltas: [] }

  const assetSign = deposit ? -1 : 1
  return {
    ...row,
    address: provider,
    action: { label: deposit ? t`Supply` : t`Withdrawal` },
    deltas: [
      { label: t`Assets`, token: borrowToken, amount: assetSign * amounts.assets },
      { label: t`Shares`, token: vaultToken, amount: -assetSign * amounts.shares },
    ],
  }
}

const toCollateralRow = (
  row: BaseRow,
  eventData: CollateralEvent,
  { collateralToken, borrowToken }: ActivityTokens,
): ActivityRow => {
  const { collateralChange, collateralChangeUsd, loanChange, loanChangeUsd } = eventData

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

  const base = { ...row, valueUsd: (debt ?? collateral)?.amountUsd, deltas: notFalsy(collateral, debt) }

  const { type, leverage, liquidation, isInSoftLiquidation } = eventData
  if (type === 'Liquidate' || (type === 'Repay' && liquidation)) {
    const isSelfLiquidation = liquidation && isAddressEqual(row.address, liquidation.liquidator)
    return {
      ...base,
      action: isSelfLiquidation ? { label: t`Close position` } : { label: t`Liquidation`, color: 'error' },
    }
  }

  switch (type) {
    case 'Borrow':
      return { ...base, action: { label: loanChange ? (leverage ? t`Leverage` : t`Borrow`) : t`Add collateral` } }
    case 'RemoveCollateral':
      return { ...base, action: { label: t`Remove collateral` } }
    case 'Repay':
      return {
        ...base,
        action: { label: isInSoftLiquidation ? t`Increase buffer` : leverage ? t`Deleverage` : t`Repay` },
      }
  }
}

export const toActivityRow = (
  { txHash, timestamp, user, amountUsd, eventData }: MarketActivityEvent,
  tokens: ActivityTokens,
): ActivityRow => {
  const row = { txHash, timestamp, address: user, valueUsd: amountUsd }

  switch (eventData.kind) {
    case 'llamma_trade':
      return toSwapRow(row, eventData, tokens)
    case 'vault_event':
      return toVaultRow(row, eventData, tokens)
    case 'collateral_event':
      return toCollateralRow(row, eventData, tokens)
  }
}

export const useMarketActivity = () => {
  const { chainId, blockchainId, marketType, controllerAddress, tokens, vaultToken } = useMarketContext()
  const { address: userAddress } = useConnection()
  const columnVisibility = useActivityVisibility(
    { hasValue: true },
    { mobile: { [ActivityColumnId.Value]: false, [ActivityColumnId.Amount]: true } },
  )
  const { pagination, onPaginationChange, apiPage } = useManualPagination()
  const [selectedKind, setSelectedKind] = useState<MarketActivityKind>()
  const [searchText, setSearchText] = useState('')
  const kinds = AVAILABLE_KINDS[marketType]
  const kind = kinds.find(value => value === selectedKind)
  const controller = loadingQ(controllerAddress)
  const softLiquidationBorrowers = combineQueries(
    [useBadDebtMarkets({ type: marketType }), controller],
    (markets, controller) =>
      markets.find(m => m.chain === blockchainId && isAddressEqual(m.controllerAddress, controller))
        ?.softLiquidationUsers,
  )
  const liquidations7d = q(useMarketLiquidations7d({ blockchainId, marketType, contractAddress: controller }))
  const activity = useMarketActivityQuery({
    blockchainId,
    marketType,
    controller,
    page: apiPage,
    perPage: pagination.pageSize,
    kinds: notFalsy(kind),
    searchText,
  })

  const table = useActivityTable({
    meta: { chainId, blockchainId, addressDisplay: evmAddressDisplay, userAddress },
    query: mapQuery(activity, ({ events }) => events.map(event => toActivityRow(event, { ...tokens, vaultToken }))),
    state: { columnVisibility, pagination },
    manualPagination: true,
    pageCount: getPageCount(activity.data?.count, pagination.pageSize),
    onPaginationChange,
  })

  const filters = {
    kind,
    options: kinds.map(value => ({ value, label: MARKET_ACTIVITY_KINDS[value] })),
    onKindChange: (value: MarketActivityKind | undefined) => {
      setSelectedKind(value)
      table.setPageIndex(0)
    },
    searchText,
    onSearch: (value: string) => {
      setSearchText(value)
      table.setPageIndex(0)
    },
  }

  return { table, filters, metrics: { softLiquidationBorrowers, liquidations7d } }
}
