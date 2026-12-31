import { getMarketEndpoint } from '@/llamalend/llama.utils'
import { getBadDebt } from '@curvefi/prices-api/liquidations'
import { MarketType } from '@evm-ui/types/market'
import { recordValues } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

type BadDebtParams = { type: MarketType }

const {
  useQuery: useBadDebtMarkets,
  getQueryOptions,
  reset,
} = queryFactory({
  queryKey: ({ type }: BadDebtParams) => ({ name: 'getBadDebt', version: 1, type }) as const,
  queryFn: ({ type }: BadDebtParams, options) => getBadDebt({ endpoint: getMarketEndpoint(type) }, options),
  category: 'llamalend.market',
  validationSuite: EmptyValidationSuite,
})

export { useBadDebtMarkets }

export const getBadDebtLendMarketsOptions = (enabled?: boolean) => getQueryOptions({ type: MarketType.Lend }, enabled)

export const getBadDebtMintMarketsOptions = (enabled?: boolean) => getQueryOptions({ type: MarketType.Mint }, enabled)

export const resetBadDebtMarkets = async () => Promise.all(recordValues(MarketType).map(type => reset({ type })))
