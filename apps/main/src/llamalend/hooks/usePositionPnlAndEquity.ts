import { useConnection } from 'wagmi'
import { getEquity } from '@/llamalend/equity-leverage.utils'
import { useMarketContext } from '@/llamalend/features/market-context'
import { usePositionCapital } from '@/llamalend/features/user-position-history/queries/position-events-summary'
import { isZapV0MintMarket } from '@/llamalend/llama.utils'
import { getPositionPnlAndRoi, type PositionPnlAndRoi } from '@/llamalend/position-pnl.utils'
import { useMarketOraclePrice } from '@/llamalend/queries/market/market-oracle-price.query'
import { useUserState } from '@/llamalend/queries/user/user-state.query'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { DISABLED_Q, type QueryProp } from '@ui/features/queries/util'

export type PositionPnlAndEquityQueries = { equity: QueryProp<Decimal>; pnl: QueryProp<PositionPnlAndRoi | null> }

/** Equity and PNL of the open borrow position */
export function usePositionPnlAndEquity(params: UserMarketParams, enabled = true): PositionPnlAndEquityQueries {
  const { marketType, controllerAddress, blockchainId } = useMarketContext()
  const { address: userAddress } = useConnection()
  const position = useUserState(params, enabled)
  const oraclePrice = useMarketOraclePrice(params, enabled)
  // The prices API reports ZapV0 leverage as unleveraged borrows and repays, so their events can't give the position's capital
  const isPnlEnabled = enabled && !isZapV0MintMarket(blockchainId, controllerAddress)
  const capital = usePositionCapital(
    marketType,
    { blockchainId, contractAddress: controllerAddress, userAddress },
    isPnlEnabled,
  )
  const equity = combineQueries([position, oraclePrice], getEquity)
  // A disabled query still selects the events another query loaded, like the activity history
  const pnl = isPnlEnabled ? combineQueries([position, capital], getPositionPnlAndRoi) : DISABLED_Q
  return { equity, pnl }
}
