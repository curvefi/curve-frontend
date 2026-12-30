import { sum } from 'lodash'
import { getMarketEndpoint } from '@/llamalend/llama.utils'
import { getLiqsAggregate } from '@curvefi/prices-api/liquidations'
import type { ContractQuery } from '@evm-ui/queries/query-types'
import type { MarketType } from '@evm-ui/types/market'
import { queryFactory } from '@ui/features/queries/factory'
import { getTimeRange } from '@ui/features/queries/time-series-history.query'
import { DAYS_PER_WEEK } from '@ui/lib/time'
import { contractValidationSuite } from '@ui/lib/validation/contract-validation'
import type { FieldsOf } from '@ui/lib/validation/types'

type MarketLiquidationsQuery = ContractQuery & { marketType: MarketType }

export const { useQuery: useMarketLiquidations7d } = queryFactory({
  queryKey: ({ marketType, blockchainId, contractAddress }: FieldsOf<MarketLiquidationsQuery>) =>
    ({ name: 'market-liquidations-7d', marketType, blockchainId, contractAddress }) as const,
  queryFn: async ({ marketType, blockchainId, contractAddress }: MarketLiquidationsQuery) => {
    const rows = await getLiqsAggregate(
      getMarketEndpoint(marketType),
      blockchainId,
      contractAddress,
      getTimeRange(DAYS_PER_WEEK),
    )
    return sum(rows.map(r => r.hardValue))
  },
  category: 'llamalend.market',
  validationSuite: contractValidationSuite,
})
