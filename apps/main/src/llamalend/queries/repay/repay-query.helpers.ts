import { getMarket, isRepayFromCollateralSupported, hasZapV2, isMintMarket } from '@/llamalend/llama.utils'
import { MarketTemplate } from '@/llamalend/llamalend.types'
import type { RepayQuery } from '@/llamalend/queries/validation/repay.types'
import type { UserMarketQuery } from '@evm-ui/queries/query-types'
import type { RouteMutationMeta } from '@evm-ui/queries/router-api/types'
import { parseMutationRoute } from '@evm-ui/queries/router-api/utils'
import { Decimal } from '@primitives/decimal.utils'
import { notFalsy } from '@primitives/objects.utils'
import type { FieldsOf } from '@ui/lib/validation/types'
import { getUserState } from '../user/user-state.query'

type RepayFields = Pick<RepayQuery, 'stateCollateral' | 'userBorrowed' | 'routeId' | 'slippage'>
export type RepayFormFields = Pick<RepayQuery, 'stateCollateral' | 'userBorrowed'>

/** Repaying with collateral from the wallet is not supported, but the llamalend.js ZapV2 methods still require it */
export const NO_USER_COLLATERAL = { userCollateral: '0' } as const

/** Returns true when repayment closes the loan using only debt tokens from the wallet. */
export const isFullRepayFromDebtToken = (isFull: boolean | undefined, stateCollateral: Decimal) =>
  !!isFull && !+stateCollateral

/**
 * Determines the appropriate repay implementation and its parameters based on the market type and leverage options.
 * We use ZapV2 to repay from collateral. Otherwise:
 * - static legacy mint markets use the deleverage zap when stateCollateral > 0 and repay from collateral is supported
 * - fallback to unleveraged repay from borrowed token. The `unleveraged*` tags mean the repay itself uses wallet
 *   tokens, even when the position is leveraged.
 */
export function getRepayImplementation(
  marketId: string | MarketTemplate,
  { stateCollateral, userBorrowed, routeId, slippage }: RepayFields,
  routeMeta?: Partial<RouteMutationMeta>,
) {
  const market = getMarket(marketId)
  const [hasUserBorrowed, hasStateCollateral] = [userBorrowed, stateCollateral].map(v => !!+v)
  if (isMintMarket(market)) {
    if (!hasStateCollateral) return ['unleveragedMint', market, [userBorrowed]] as const
    if (hasZapV2(market) && !hasUserBorrowed) {
      const route = (routeMeta as RouteMutationMeta) ?? parseMutationRoute(market, { routeId, slippage, isRepay: true })
      return ['zapV2', market.leverageZapV2, [{ stateCollateral, ...NO_USER_COLLATERAL, ...route }]] as const
    }
    if (hasStateCollateral && !hasUserBorrowed && isRepayFromCollateralSupported(market))
      return ['deleverage', market.deleverage, [stateCollateral]] as const
  } else {
    if (!hasStateCollateral) return ['unleveragedLend', market.loan, [{ debt: userBorrowed }]] as const
    if (hasZapV2(market) && !hasUserBorrowed) {
      const route = (routeMeta as RouteMutationMeta) ?? parseMutationRoute(market, { routeId, slippage, isRepay: true })
      return ['zapV2', market.leverageZapV2, [{ stateCollateral, ...NO_USER_COLLATERAL, ...route }]] as const
    }
  }
  throw new Error(
    // eslint-disable-next-line @typescript-eslint/no-base-to-string, @typescript-eslint/restrict-template-expressions -- Existing violation before enabling this rule.
    `Invalid repay implementation for ${market.constructor.name} market: ${marketId} with ${notFalsy(
      hasUserBorrowed && 'user borrowed',
      hasStateCollateral && 'state collateral',
    ).join(', ')}`,
  )
}

export function getRepayImplementationType(
  marketId: string | MarketTemplate,
  { stateCollateral, userBorrowed }: FieldsOf<RepayFormFields>,
) {
  const routeMeta = {} // we are ignoring the args in this helper anyway
  const [implementationType] = getRepayImplementation(
    marketId,
    {
      stateCollateral: stateCollateral ?? '0',
      userBorrowed: userBorrowed ?? '0',
      slippage: '0', // irrelevant for this specific helper
      routeId: undefined,
    },
    routeMeta,
  )
  return implementationType
}

export const isZapV2Repay = ({ marketId, ...fields }: FieldsOf<RepayFormFields & { marketId: string }>) =>
  !!marketId && getRepayImplementationType(marketId, fields) === 'zapV2'

/**
 * This helper gets the user's debt from the user state query cache and converts it to a number. It is only safe to use
 * in when the user state query was called before (usually checked in the validation).
 */
export const getUserDebtFromQueryCache = ({ chainId, userAddress, marketId }: UserMarketQuery) =>
  +(getUserState({ chainId, marketId, userAddress })?.debt ?? 0)
