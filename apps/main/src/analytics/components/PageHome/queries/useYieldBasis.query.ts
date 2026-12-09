import { getCrvUsdYieldBasisHistory, getYieldBasisVolume } from '@curvefi/prices-api/yield-basis'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useYieldBasis } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'yield-basis-crvusd' }) as const,
  queryFn: async () => {
    const [history, volume] = await Promise.all([
      getCrvUsdYieldBasisHistory('ethereum'),
      getYieldBasisVolume('ethereum'),
    ])
    return { history: history.data, volume: volume.stats }
  },
  validationSuite: EmptyValidationSuite,
})
