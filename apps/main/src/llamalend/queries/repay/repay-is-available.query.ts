import { getUserStateOptions } from '@/llamalend/queries/user/user-state.query'
import type { RepayQuery, RepayParams } from '@/llamalend/queries/validation/repay.types'
import { repayValidationSuite } from '@/llamalend/queries/validation/repay.validation'
import { queryFactory } from '@ui/features/queries/factory'
import { getRepayImplementation, getUserDebtFromQueryCache } from './repay-query.helpers'

export const { useQuery: useRepayIsAvailable, invalidate: invalidateRepayIsAvailable } = queryFactory({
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
      name: 'repayIsAvailable',
      chainId,
      marketId,
      userAddress,
      stateCollateral,
      userBorrowed,
      slippage,
      routeId,
    }) as const,
  queryFn: async ({
    chainId,
    marketId,
    stateCollateral,
    userBorrowed,
    userAddress,
    slippage,
    routeId,
  }: RepayQuery): Promise<boolean> => {
    const [type, impl, args] = getRepayImplementation(marketId, { stateCollateral, userBorrowed, slippage, routeId })
    switch (type) {
      case 'zapV2':
        return await impl.repayIsAvailable(...args)
      case 'deleverage':
        return await impl.isAvailable(...args, userAddress)
      case 'unleveragedMint':
      case 'unleveragedLend':
        // For unleveraged repay, repayment is available when user has debt
        return !!getUserDebtFromQueryCache({ chainId, marketId, userAddress })
    }
  },
  category: 'llamalend.repay',
  validationSuite: repayValidationSuite({ requireLeverageSupported: false, validateMax: false }),
  dependencies: params => [getUserStateOptions(params)],
})
