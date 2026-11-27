import { getUserStateKey } from '@/llamalend/queries/user/user-state.query'
import type { RepayQuery, RepayParams } from '@/llamalend/queries/validation/repay.types'
import { repayValidationSuite } from '@/llamalend/queries/validation/repay.validation'
import type { Decimal } from '@primitives/decimal.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { decimal } from '@ui/lib/decimal'
import { getRepayImplementation, getUserDebtFromQueryCache } from './repay-query.helpers'

type RepayExpectedBorrowedResult = {
  totalBorrowed: Decimal
  borrowedFromStateCollateral?: Decimal
  borrowedFromUserCollateral?: Decimal
  userBorrowed?: Decimal
  avgPrice?: Decimal
}

export const {
  useQuery: useRepayExpectedBorrowed,
  queryKey: repayExpectedBorrowedQueryKey,
  invalidate: invalidateRepayExpectedBorrowed,
  reset: resetRepayExpectedBorrowed,
} = queryFactory({
  queryKey: ({
    chainId,
    marketId,
    stateCollateral = '0',
    userBorrowed = '0',
    userAddress,
    slippage,
    routeId,
  }: RepayParams) =>
    ({
      name: 'repayExpectedBorrowed',
      chainId,
      marketId,
      userAddress,
      stateCollateral,
      userBorrowed,
      slippage,
      routeId,
    }) as const,
  queryFn: async ({ chainId, marketId, userAddress, stateCollateral, userBorrowed, slippage, routeId }: RepayQuery) => {
    const [type, impl, args] = getRepayImplementation(marketId, { stateCollateral, userBorrowed, routeId, slippage })
    switch (type) {
      case 'zapV2':
        return (await impl.repayExpectedBorrowed(...args)) as RepayExpectedBorrowedResult
      case 'deleverage': {
        // `stablecoins` is already the amount of the best route
        const { stablecoins } = await impl.repayStablecoins(...args)
        return { totalBorrowed: stablecoins as Decimal }
      }
      case 'unleveragedMint':
      case 'unleveragedLend':
        return {
          totalBorrowed: decimal(getUserDebtFromQueryCache({ chainId, marketId, userAddress }) - +userBorrowed)!,
        }
    }
  },
  category: 'llamalend.repay',
  validationSuite: repayValidationSuite({ leverageRequired: false, validateMax: false, requireIsFull: false }),
  dependencies: params => [getUserStateKey(params)],
})
