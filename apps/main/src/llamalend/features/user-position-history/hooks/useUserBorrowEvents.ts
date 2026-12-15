import { useMemo } from 'react'
import type { MarketTokens } from '@/llamalend/llama.utils'
import type { LlamaChainId } from '@evm-ui/features/connect-wallet/lib/types'
import type { UserContractQuery } from '@evm-ui/queries/query-types'
import { MarketType } from '@evm-ui/types/market'
import { BlockchainIds } from '@evm-ui/utils/network'
import type { Address, Hex } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { type Nullish, pick } from '@primitives/objects.utils'
import { q, type QueryProp } from '@ui/features/queries/util'
import { decimalDiv } from '@ui/lib/decimal'
import { type ApiCollateralEvent, getOpeningLeverage } from '../collateral-events.utils'
import { addPendingTx } from '../queries/pending-txs'
import {
  invalidateUserCrvUsdCollateralEventsQuery,
  resetUserCrvUsdCollateralEventsQuery,
  useUserCrvUsdCollateralEventsQuery,
} from '../queries/user-crvusd-collateral-events'
import {
  invalidateUserLendCollateralEventsQuery,
  resetUserLendCollateralEventsQuery,
  useUserLendCollateralEventsQuery,
} from '../queries/user-lend-collateral-events'
import { getIsZapLeveraged } from '../zap-leverage.utils'

/**
 * Types:
 * Add collateral = "Borrow" type when collateral incresases but debt doesn't.
 * Partial liquidation = a liquidation that leaves the position open.
 * Self liquidation = a liquidation that closes the position, by the user.
 * Hard liquidation = a liquidation that closes the position, not by the user.
 * Borrow more = "Borrow" type when debt increases but collateral doesn't.
 * Repay and Close = "Repay" when debt goes to 0.
 */
export type UserBorrowEventType =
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
  'user',
  'loanChange',
  'loanChangeUsd',
  'collateralChange',
  'collateralChangeUsd',
  'timestamp',
  'txHash',
] as const

export type ParsedUserBorrowEvent = Pick<ApiCollateralEvent, (typeof OriginalFields)[number]> & {
  chainId: number
  type: UserBorrowEventType
} & Partial<MarketTokens>

export type UserBorrowEvents = {
  events: ParsedUserBorrowEvent[]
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
): UserBorrowEventType => {
  // when !previousEvent it's the first event. if isPositionClosed, the next 'Borrow' must be 'Open position'
  if (type === 'Borrow' && (!previousEvent || previousEvent.isPositionClosed)) return 'Open Position'
  if (type === 'Borrow' && loanChange > 0 && collateralChange === 0) return 'Borrow More'
  if (type === 'Borrow' && collateralChange > 0 && loanChange === 0) return 'Add Collateral'
  if (liquidation != null || type === 'Liquidate')
    return isPositionClosed
      ? liquidation?.liquidator === user
        ? 'Self Liquidation'
        : 'Hard Liquidation'
      : 'Partial Liquidation'
  if (type === 'Repay' && isPositionClosed) return 'Repay and Close'
  if (type === 'RemoveCollateral') return 'Remove Collateral'
  return type
}

export type UserBorrowEventsProps = {
  app: MarketType
  userAddress: Address | undefined
  controllerAddress: Address | undefined
  chainId: LlamaChainId
  tokens: Partial<MarketTokens>
}

export const useUserBorrowEvents = ({
  app,
  userAddress,
  controllerAddress,
  chainId,
  tokens: { collateralToken, borrowToken },
}: UserBorrowEventsProps): QueryProp<UserBorrowEvents> => {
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

const COLLATERAL_EVENTS = {
  [MarketType.Lend]: { invalidate: invalidateUserLendCollateralEventsQuery, reset: resetUserLendCollateralEventsQuery },
  [MarketType.Mint]: {
    invalidate: invalidateUserCrvUsdCollateralEventsQuery,
    reset: resetUserCrvUsdCollateralEventsQuery,
  },
}

/** With `txHash`, empties the events and reloads them with that transaction, so they never show the history without it. */
export const invalidateUserCollateralEvents = ({
  marketType,
  txHash,
  ...params
}: UserContractQuery & { marketType: MarketType; txHash?: Hex }) => {
  const { invalidate, reset } = COLLATERAL_EVENTS[marketType]
  if (txHash) addPendingTx(params, txHash)
  return txHash ? reset(params) : invalidate(params)
}
