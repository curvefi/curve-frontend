import { isZapV0MintMarket } from '@/llamalend/llama.utils'
import type { UserContractParams } from '@evm-ui/queries/query-types'
import { type ApiCollateralEvent, getOpenPositionEvents, isZapDeposit } from './collateral-events.utils'

/**
 * Whether the open position deposited through the leverage zap. Only events after the last closed position count, so a
 * closed leveraged loan doesn't mark a new unleveraged borrow.
 * Null when the history can't tell: the prices API reports the zap borrows of V0 zap mint markets as unleveraged borrows.
 */
export const getIsZapLeveraged = (
  events: ApiCollateralEvent[],
  { blockchainId, contractAddress }: Pick<UserContractParams, 'blockchainId' | 'contractAddress'>,
) => (isZapV0MintMarket(blockchainId, contractAddress) ? null : getOpenPositionEvents(events).some(isZapDeposit))
