import { useMemo } from 'react'
import type { UserBorrowEvents } from '@/llamalend/features/user-position-history/hooks/useUserBorrowEvents'
import {
  hasZapV2,
  isPositionLeveraged,
  isRepayFromCollateralSupported,
  type MarketToken,
  type MarketTokensOrEmpty,
} from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { useLlamalendEquityLeverage } from '@evm-ui/hooks/useFeatureFlags'
import { type Nullish, maybe, notFalsy } from '@primitives/objects.utils'
import type { QueryProp } from '@ui/features/queries/util'
import type { TokenOption } from '@ui/features/select-token/types'
import { usePreviousValue } from '@ui/hooks/usePreviousValue'
import { useResettableState } from '@ui/hooks/useResettableState'
import { useMarketContext } from '../../market-context'

export type RepayTokenOption = TokenOption & { field: 'stateCollateral' | 'userBorrowed' }

/** The market can repay from the position collateral, and a ZapV2 market has a route provider for the swap */
const isRepayFromCollateralAvailable = (market: MarketTemplate | Nullish, hasLeverageProvider: boolean) =>
  !!market && isRepayFromCollateralSupported(market) && (!hasZapV2(market) || hasLeverageProvider)

/**
 * Get token options for repayment based on market and network
 */
const getRepayTokenOptions = ({
  borrowToken,
  collateralToken,
  blockchainId,
  market,
  hasLeverageProvider,
}: {
  borrowToken: MarketToken | undefined
  collateralToken: MarketToken | undefined
  blockchainId: string
  market: MarketTemplate | Nullish
  hasLeverageProvider: boolean
}) =>
  notFalsy<RepayTokenOption>(
    borrowToken && { ...borrowToken, chain: blockchainId, field: 'userBorrowed' },
    collateralToken &&
      isRepayFromCollateralAvailable(market, hasLeverageProvider) && {
        ...collateralToken,
        chain: blockchainId,
        field: 'stateCollateral',
      },
  )

/**
 * Hook that returns repay token options, containing the logic to select between different repayment sources
 */
export const useRepayTokens = ({
  tokens: { borrowToken, collateralToken },
  blockchainId,
  collateralEvents,
}: {
  tokens: MarketTokensOrEmpty
  blockchainId: string
  collateralEvents: QueryProp<UserBorrowEvents>
}) => {
  const { market, leverageProviders } = useMarketContext()
  const tokens = useMemo(
    () =>
      getRepayTokenOptions({
        borrowToken,
        collateralToken,
        blockchainId,
        market,
        hasLeverageProvider: !!leverageProviders?.length,
      }),
    [borrowToken, collateralToken, blockchainId, market, leverageProviders?.length],
  )
  const isEquityLeverageFlag = useLlamalendEquityLeverage()
  const isLeveraged = maybe(collateralEvents.data, events =>
    isEquityLeverageFlag ? events.isZapLeveraged : isPositionLeveraged(events.originalLeverage),
  )
  const field = isLeveraged === true ? 'stateCollateral' : isLeveraged === false ? 'userBorrowed' : undefined
  // kept while the events reload after a transaction, so the user's choice is only overridden when the position changes
  const defaultField = usePreviousValue(tokens.find(t => t.field === field)?.field)
  const [token, setToken] = useResettableState(() => tokens.find(t => t.field === defaultField), [defaultField])
  // Market or provider changes can remove a repayment source, so keep the selection within the current options.
  const selectedToken = tokens.find(({ field }) => field === token?.field) ?? tokens[0]
  return { tokens, token: selectedToken, onToken: setToken }
}
