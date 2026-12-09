import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { getCurveTvlByChain } from './defillama'

export const { useQuery: useCurveTvl } = queryFactory({
  category: 'analytics.external',
  queryKey: () => ({ name: 'curve-tvl-by-chain' }) as const,
  queryFn: getCurveTvlByChain,
  validationSuite: EmptyValidationSuite,
})
