import { fetchJson } from '@primitives/fetch.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useVotiumEfficiency } = queryFactory({
  queryKey: () => ({ name: 'votium-efficiency' }) as const,
  queryFn: async () => {
    const { rewardPerDollarBribe } = await fetchJson<{ rewardPerDollarBribe: number }>('/api/router/v1/votium')
    return rewardPerDollarBribe
  },
  category: 'dao.stats',
  validationSuite: EmptyValidationSuite,
})
