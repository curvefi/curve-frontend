import { z } from 'zod/v4'
import { getHost } from '@curvefi/prices-api'
import { fetchJson } from '@primitives/fetch.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

// Parsed here rather than in prices-api so analytics changes stay inside analytics.
const chainFeesSchema = z.object({
  chains: z.array(
    z.object({
      chain: z.string(),
      total_fees: z.number(),
      fees_to_lp: z.number().optional(),
      fees_to_dao: z.number().optional(),
      fees_to_treasury: z.number().optional(),
    }),
  ),
})

/** Last 24h fees per chain, with the split between LPs, the DAO and the treasury. */
const getChainFees = async () =>
  chainFeesSchema
    .parse(await fetchJson(`${getHost()}/v1/chains/fees`))
    .chains.map(x => ({
      chain: x.chain,
      totalDailyFeesUSD: x.total_fees,
      feesToLp: x.fees_to_lp,
      feesToDao: x.fees_to_dao,
      feesToTreasury: x.fees_to_treasury,
    }))

export const { useQuery: useChainFees } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'chain-fees', split: true }) as const,
  queryFn: getChainFees,
  validationSuite: EmptyValidationSuite,
})
