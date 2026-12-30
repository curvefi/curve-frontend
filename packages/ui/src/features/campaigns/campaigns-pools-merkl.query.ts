import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { fetchMerklRewards } from './merkl'

export const {
  getQueryOptions: getCampaignsPoolsMerklOptions,
  queryKey: getCampaignsPoolsMerklQueryKey,
  reset: resetCampaignsPoolsMerkl,
} = queryFactory({
  queryKey: () => ({ name: 'campaigns-pools-merkl', version: 2 }) as const,
  queryFn: (_, options) =>
    fetchMerklRewards({ mainProtocolId: 'curve', test: false, status: 'LIVE', action: 'POOL' }, options),
  validationSuite: EmptyValidationSuite,
  category: 'global.campaigns',
})
