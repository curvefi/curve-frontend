import { test } from 'vest'
import { getMarketEndpoint } from '@/llamalend/llama.utils'
import { getMarketActivity, type GetMarketActivityParams } from '@curvefi/prices-api/lending'
import { MarketType } from '@evm-ui/types/market'
import { recordValues } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { contractValidationGroup } from '@ui/lib/validation/contract-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'

type MarketActivityQuery = Omit<GetMarketActivityParams, 'endpoint'> & { marketType: MarketType }
type MarketActivityParams = FieldsOf<MarketActivityQuery>

export const { useQuery: useMarketActivityQuery } = queryFactory({
  queryKey: ({ marketType, blockchainId, controller, page, perPage, kinds, searchText }: MarketActivityParams) =>
    ({ name: 'market-activity', marketType, blockchainId, controller, page, perPage, kinds, searchText }) as const,
  queryFn: ({ marketType, ...params }: MarketActivityQuery) =>
    getMarketActivity({ ...params, endpoint: getMarketEndpoint(marketType) }),
  category: 'llamalend.market',
  validationSuite: createValidationSuite(({ blockchainId, controller, marketType }: MarketActivityParams) => {
    contractValidationGroup({ blockchainId, contractAddress: controller })
    test('marketType', 'Invalid market type', () => {
      enforce(marketType).isNotEmpty().inside(recordValues(MarketType))
    })
  }),
})
