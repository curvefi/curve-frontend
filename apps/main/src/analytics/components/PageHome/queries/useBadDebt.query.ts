import { getBadDebt } from '@curvefi/prices-api/liquidations'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useBadDebt } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'bad-debt' }) as const,
  queryFn: async () => {
    const [crvusd, lending] = await Promise.all([
      getBadDebt({ endpoint: 'crvusd' }),
      getBadDebt({ endpoint: 'lending' }),
    ])
    return [
      ...crvusd.map(x => ({ ...x, kind: 'crvusd' as const })),
      ...lending.map(x => ({ ...x, kind: 'lending' as const })),
    ]
  },
  validationSuite: EmptyValidationSuite,
})
