import { getMarketEndpoint } from '@/llamalend/llama.utils'
import { getBadDebt } from '@curvefi/prices-api/liquidations'
import { MarketType } from '@evm-ui/types/market'
import { recordValues } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

type BadDebtParams = { type: MarketType }

const { getQueryOptions: getBadDebtMarketsOptionsQuery, reset: resetBadDebtMarketsQuery } = queryFactory({
  queryKey: ({ type }: BadDebtParams) => ({ name: 'getBadDebt', version: 1, type }) as const,
  queryFn: ({ type }: BadDebtParams, options) => getBadDebt({ endpoint: getMarketEndpoint(type) }, options),
  category: 'llamalend.market',
  validationSuite: EmptyValidationSuite,
})

export const getBadDebtLendMarketsOptions = (enabled?: boolean) =>
  getBadDebtMarketsOptionsQuery({ type: MarketType.Lend }, enabled)

export const getBadDebtMintMarketsOptions = (enabled?: boolean) =>
  getBadDebtMarketsOptionsQuery({ type: MarketType.Mint }, enabled)

export const resetBadDebtMarkets = async () =>
  Promise.all(recordValues(MarketType).map(type => resetBadDebtMarketsQuery({ type })))
