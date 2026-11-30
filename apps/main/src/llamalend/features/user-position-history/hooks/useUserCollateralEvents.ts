import { useMemo } from 'react'
import type { MarketTokens } from '@/llamalend/llama.utils'
import { getUserMarketCollateralEvents as getCrvUsdUserCollateralEvents } from '@curvefi/prices-api/crvusd'
import { getUserMarketCollateralEvents as getLendUserCollateralEvents } from '@curvefi/prices-api/lending'
import type { LlamaChainId } from '@evm-ui/features/connect-wallet/lib/types'
import type { UserContractQuery } from '@evm-ui/queries/query-types'
import { MarketType } from '@evm-ui/types/market'
import { BlockchainIds } from '@evm-ui/utils/network'
import type { Address, Hex } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { type Nullish, pick } from '@primitives/objects.utils'
import type { DefaultError, QueryKey } from '@tanstack/react-query'
import { queryClient } from '@ui/features/queries/query-client'
import type { QueryOptions } from '@ui/features/queries/query-hooks'
import { q, type QueryProp } from '@ui/features/queries/util'
import { decimalDiv } from '@ui/lib/decimal'
import { type ApiCollateralEvent, getOpeningLeverage } from '../collateral-events.utils'
import {
  getUserCrvUsdCollateralEventsOptions,
  invalidateUserCrvUsdCollateralEventsQuery,
  useUserCrvUsdCollateralEventsQuery,
} from '../queries/user-crvusd-collateral-events'
import {
  getUserLendCollateralEventsOptions,
  invalidateUserLendCollateralEventsQuery,
  useUserLendCollateralEventsQuery,
} from '../queries/user-lend-collateral-events'
import { getIsZapLeveraged } from '../zap-leverage.utils'

/**
 * Types:
 * Add collateral = "Borrow" type when collateral incresases but debt doesn't.
 * Self liquidation = "Liquidate" when the liquidator is the user.
 * Hard liquidation = "Liquidate" when the liquidator is not the user.
 * Partial liquidation = "Repay" type with a liquidation object (lending API soft liquidation).
 * Borrow more = "Borrow" type when debt increases but collateral doesn't.
 * Repay and Close = "Repay" when debt goes to 0.
 */
export type UserCollateralEventType =
  | 'Open Position'
  | 'Borrow'
  | 'Liquidate'
  | 'Repay'
  | 'Repay and Close'
  | 'Remove Collateral'
  | 'Borrow More'
  | 'Add Collateral'
  | 'Self Liquidation'
  | 'Hard Liquidation'
  | 'Partial Liquidation'

const OriginalFields = [
  'loanChange',
  'loanChangeUsd',
  'collateralChange',
  'collateralChangeUsd',
  'timestamp',
  'txHash',
] as const

export type ParsedUserCollateralEvent = Pick<ApiCollateralEvent, (typeof OriginalFields)[number]> & {
  chainId: number
  type: UserCollateralEventType
} & Partial<MarketTokens>

export type UserCollateralEvents = {
  events: ParsedUserCollateralEvent[]
  /** @deprecated Total deposit ÷ deposit from the user. Use `isZapLeveraged` to know if the position borrowed through the zap. */
  originalLeverage: Decimal
  /** The open position borrowed through the leverage zap, null when the history can't tell */
  isZapLeveraged: boolean | null
  /** The leverage the open position opened at */
  openingLeverage: Decimal | Nullish
}

const parseEventType = (
  { type, loanChange, collateralChange, liquidation, user, isPositionClosed }: ApiCollateralEvent,
  previousEvent: ApiCollateralEvent | undefined,
): UserCollateralEventType => {
  // when !previousEvent it's the first event. if isPositionClosed, the next 'Borrow' must be 'Open position'
  if (type === 'Borrow' && (!previousEvent || previousEvent.isPositionClosed)) return 'Open Position'
  if (type === 'Borrow' && loanChange > 0 && collateralChange === 0) return 'Borrow More'
  if (type === 'Borrow' && collateralChange > 0 && loanChange === 0) return 'Add Collateral'
  if (type === 'Repay' && liquidation != null) return 'Partial Liquidation'
  if (type === 'Liquidate' && liquidation?.liquidator === user) return 'Self Liquidation'
  if (type === 'Liquidate') return 'Hard Liquidation'
  if (type === 'Repay' && isPositionClosed) return 'Repay and Close'
  if (type === 'RemoveCollateral') return 'Remove Collateral'
  return type
}

export type UserCollateralEventsProps = {
  app: MarketType
  userAddress: Address | undefined
  controllerAddress: Address | undefined
  chainId: LlamaChainId
  tokens: Partial<MarketTokens>
}

export const useUserCollateralEvents = ({
  app,
  userAddress,
  controllerAddress,
  chainId,
  tokens: { collateralToken, borrowToken },
}: UserCollateralEventsProps): QueryProp<UserCollateralEvents> => {
  const params = { blockchainId: BlockchainIds[chainId], contractAddress: controllerAddress, userAddress }
  const { data, isLoading, error } = {
    [MarketType.Lend]: useUserLendCollateralEventsQuery(params, app === MarketType.Lend),
    [MarketType.Mint]: useUserCrvUsdCollateralEventsQuery(params, app === MarketType.Mint),
  }[app]
  return useMemo(
    () =>
      q({
        data: data && {
          originalLeverage: Number(data.totalDepositFromUserPrecise)
            ? decimalDiv(data.totalDepositPrecise, data.totalDepositFromUserPrecise)
            : '0', // deposit should only be 0 if there is no loan, this is just a guard for div-by-zero errors
          isZapLeveraged: getIsZapLeveraged(data.events, {
            blockchainId: BlockchainIds[chainId],
            contractAddress: controllerAddress,
          }),
          openingLeverage: getOpeningLeverage(data.events),
          events:
            data.events
              .map((event, index, events) => ({
                chainId,
                type: parseEventType(event, events[index - 1]),
                borrowToken,
                collateralToken,
                ...pick(event, ...OriginalFields),
              }))
              .toReversed() || [],
        },
        isLoading,
        error,
      }),
    [data, isLoading, error, chainId, controllerAddress, borrowToken, collateralToken],
  )
}

/**
 * Clears the query, then fills it with `fetchEvents`. While it runs every consumer shows loading: a plain refetch would
 * show the old history, and a refetch started meanwhile joins this one instead of starting its own.
 */
const refetchInPlace = <TData, TKey extends QueryKey>(
  options: QueryOptions<TData, DefaultError, TData, TKey>,
  fetchEvents: () => Promise<TData>,
) => {
  queryClient.getQueryCache().find({ queryKey: options.queryKey, exact: true })?.reset()
  // No retries: only the first attempt is sure to use `fetchEvents`. Clearing the query re-renders its components,
  // which put the plain fetch function back, so a retry would silently load the history without the transaction.
  // On failure we'd rather show the error.
  return queryClient.query({ ...options, queryFn: fetchEvents, retry: false })
}

const invalidateLendEvents = (params: UserContractQuery, txHash?: Hex) =>
  txHash
    ? refetchInPlace(getUserLendCollateralEventsOptions(params), () =>
        getLendUserCollateralEvents(params.userAddress, params.blockchainId, params.contractAddress, txHash),
      )
    : invalidateUserLendCollateralEventsQuery(params)

const invalidateCrvUsdEvents = (params: UserContractQuery, txHash?: Hex) =>
  txHash
    ? refetchInPlace(getUserCrvUsdCollateralEventsOptions(params), () =>
        getCrvUsdUserCollateralEvents(params.userAddress, params.blockchainId, params.contractAddress, txHash),
      )
    : invalidateUserCrvUsdCollateralEventsQuery(params)

/**
 * Invalidates the user's collateral events. With `txHash` they're refetched through `new_tx`: the prices API imports
 * that transaction before it responds, so the events include it, leverage zap marker included.
 */
export const invalidateUserCollateralEvents = (marketType: MarketType, params: UserContractQuery, txHash?: Hex) =>
  ({ [MarketType.Lend]: invalidateLendEvents, [MarketType.Mint]: invalidateCrvUsdEvents })[marketType](params, txHash)
