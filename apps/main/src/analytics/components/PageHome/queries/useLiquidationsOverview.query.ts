import { getTotalOverview } from '@curvefi/prices-api/liquidations'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useLiquidationsOverview } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'liquidations-total-overview' }) as const,
  queryFn: async () => {
    const [crvusd, lending] = await Promise.all([
      getTotalOverview({ endpoint: 'crvusd' }),
      getTotalOverview({ endpoint: 'lending' }),
    ])
    return { crvusd, lending }
  },
  validationSuite: EmptyValidationSuite,
})
