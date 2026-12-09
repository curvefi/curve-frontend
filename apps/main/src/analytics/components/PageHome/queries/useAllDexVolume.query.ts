import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { getAllDexVolume } from './defillama'

export const { useQuery: useAllDexVolume } = queryFactory({
  category: 'analytics.external',
  queryKey: () => ({ name: 'all-dex-volume' }) as const,
  queryFn: getAllDexVolume,
  validationSuite: EmptyValidationSuite,
})
