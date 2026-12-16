import { getBorrowMoreImplementationArgs } from '@/llamalend/queries/borrow-more/borrow-more-query.helpers'
import type { BorrowMoreParams, BorrowMoreQuery } from '@/llamalend/queries/validation/borrow-more.validation'
import { leveragedBorrowMoreValidationSuite } from '@/llamalend/queries/validation/borrow-more.validation'
import type { Decimal } from '@primitives/decimal.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { q } from '@ui/features/queries/util'
import { decimal } from '@ui/lib/decimal'
import { useUserCurrentLeverage } from '../user/user-current-leverage.query'

/**
 * Query to get expected leverage after borrow more with leverage enabled.
 * @deprecated Collateral leverage: collateral ÷ collateral deposited by the user, wrong after soft liquidation. Use `useEquityLeverage`.
 */
export const { useQuery: useBorrowMoreFutureLeverage, invalidate: invalidateBorrowMoreFutureLeverage } = queryFactory({
  queryKey: ({
    chainId,
    marketId,
    userAddress,
    userCollateral = '0',
    userBorrowed = '0',
    debt = '0',
    maxDebt,
    slippage,
    leverageEnabled,
    routeId,
  }: BorrowMoreParams) =>
    ({
      name: 'borrowMoreFutureLeverage',
      chainId,
      marketId,
      userAddress,
      userCollateral,
      userBorrowed,
      debt,
      maxDebt,
      slippage,
      leverageEnabled,
      routeId,
    }) as const,
  queryFn: async ({
    marketId,
    userCollateral = '0',
    userBorrowed = '0',
    debt = '0',
    leverageEnabled,
    routeId,
    slippage,
  }: BorrowMoreQuery): Promise<Decimal | null> => {
    const [type, impl, args] = getBorrowMoreImplementationArgs(marketId, {
      userCollateral,
      userBorrowed,
      debt,
      leverageEnabled,
      routeId,
      slippage,
    })
    switch (type) {
      case 'zapV2':
        return decimal(await impl.borrowMoreFutureLeverage(...args)) ?? null
      case 'unleveraged':
        throw new Error('Future leverage is not applicable for unleveraged borrow more')
    }
  },
  category: 'llamalend.borrowMore',
  validationSuite: leveragedBorrowMoreValidationSuite,
})

/**
 * Returns the future leverage for borrowing more, when `params` are valid. Otherwise, returns the current leverage
 * @deprecated Collateral leverage: collateral ÷ collateral deposited by the user, wrong after soft liquidation. Use `useEquityLeverage`.
 */
export function useBorrowMoreCollateralLeverage(params: BorrowMoreParams, enabled?: boolean) {
  const current = useUserCurrentLeverage(params, enabled)
  const future = useBorrowMoreFutureLeverage(params, enabled)
  return q(future.isEnabled ? future : current)
}
