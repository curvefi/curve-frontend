import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { getCurveDexVolumeByChain } from './defillama'

export const { useQuery: useCurveDexVolume } = queryFactory({
  category: 'analytics.external',
  queryKey: () => ({ name: 'curve-dex-volume-by-chain' }) as const,
  queryFn: getCurveDexVolumeByChain,
  validationSuite: EmptyValidationSuite,
})
