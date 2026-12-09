import { getTxs, getUsers } from '@curvefi/prices-api/chains'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useChainActivity } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'chain-activity' }) as const,
  queryFn: async () => {
    const [txs, users] = await Promise.all([getTxs(), getUsers()])
    return { txs, users }
  },
  validationSuite: EmptyValidationSuite,
})
