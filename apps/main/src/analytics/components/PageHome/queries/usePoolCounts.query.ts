import { listPoolChains, listPools } from '@curvefi/prices-api/pools'
import { Chain } from '@primitives/network.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

const MONTHS = 12
const MONTH_SECONDS = 30 * 86_400

/** Only the count is used, so ask for a single pool. */
const countPools = async (params: Omit<Parameters<typeof listPools>[0], 'pagination'>) =>
  (await listPools({ ...params, pagination: 1 })).count

/**
 * Pools on every chain, and pools created per 30 days on Ethereum, oldest first.
 * shortcut: one request per count, so the history is Ethereum only; ask the API for a creation histogram before shipping.
 */
const getPoolCounts = async () => {
  const now = Math.floor(Date.now() / 1000)
  const chains = await listPoolChains()
  const [totals, created] = await Promise.all([
    Promise.all(chains.map(({ chainId }) => countPools({ chainId }))),
    Promise.all(
      Array.from({ length: MONTHS }, (_, i) =>
        countPools({
          chainId: Chain.Ethereum,
          minCreationDate: now - (MONTHS - i) * MONTH_SECONDS,
          maxCreationDate: now - (MONTHS - 1 - i) * MONTH_SECONDS,
        }),
      ),
    ),
  ])
  return { total: totals.reduce((a, b) => a + b, 0), created }
}

export const { useQuery: usePoolCounts } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'pool-counts' }) as const,
  queryFn: getPoolCounts,
  validationSuite: EmptyValidationSuite,
})
