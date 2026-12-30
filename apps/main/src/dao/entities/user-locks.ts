import { getUserLocks, type UserLock } from '@curvefi/prices-api/dao'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export type UserLockFormatted = Omit<UserLock, 'amount' | 'lockedBalance'> & { amount: number; lockedBalance: number }

export const { useQuery: useUserLocksQuery, invalidate: invalidateUserLocks } = queryFactory({
  queryKey: ({ userAddress }: { userAddress: string }) => ({ name: 'user-locks', userAddress }) as const,
  queryFn: async ({ userAddress }: { userAddress: string }, options): Promise<UserLockFormatted[]> => {
    const response = await getUserLocks(userAddress, options)

    return response.map(lock => ({
      ...lock,
      amount: Number(lock.amount) / 1e18,
      lockedBalance: Number(lock.lockedBalance) / 1e18,
    }))
  },
  category: 'dao.user',
  validationSuite: EmptyValidationSuite,
})
