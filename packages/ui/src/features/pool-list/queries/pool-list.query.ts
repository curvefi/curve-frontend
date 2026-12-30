import { listLitePoolChains, listPoolChains, listPools, type ListPoolsParams } from '@curvefi/prices-api/pools'
import { queryFactory } from '@ui/features/queries/factory'
import { getPageCount } from '@ui/features/tables/data-table.utils'
import { ACTIVE_POOL_DAYS, MILLISECONDS_PER_SECOND, SECONDS_PER_DAY } from '@ui/lib/time'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { pricesApiChainIdValidationSuite } from '@ui/lib/validation/prices-api-validation'
import { type FieldsOf } from '@ui/lib/validation/types'

type PoolListRequestParams = Pick<
  ListPoolsParams,
  | 'page'
  | 'searchString'
  | 'poolType'
  | 'minTvl'
  | 'maxTvl'
  | 'minVolume'
  | 'maxVolume'
  | 'minApy'
  | 'maxApy'
  | 'minCreationDate'
  | 'maxCreationDate'
  | 'sortBy'
  | 'sortDirection'
>
type PoolListQuery = Pick<ListPoolsParams, 'chainId'> &
  PoolListRequestParams & { pageSize?: ListPoolsParams['pagination']; activePoolsFilter?: boolean }
type PoolListParams = FieldsOf<PoolListQuery>

/** Applies active pools filter to given params, except when the given params have stronger constraints. */
const applyActivePoolsFilter = (params: ListPoolsParams): ListPoolsParams => ({
  ...params,
  minTvl: Math.max(params.minTvl ?? 0, Number.MIN_VALUE),
  maxCreationDate: Math.min(
    params.maxCreationDate ?? Infinity,
    Math.floor(Date.now() / MILLISECONDS_PER_SECOND) - ACTIVE_POOL_DAYS * SECONDS_PER_DAY,
  ),
})

export const getPoolListRootQueryKey = ({ chainId }: Pick<PoolListParams, 'chainId'>) =>
  ({ name: 'listPools', chainId }) as const

export const { useQuery: usePoolList } = queryFactory({
  queryKey: ({
    chainId,
    page,
    pageSize,
    activePoolsFilter,
    searchString,
    poolType,
    minTvl,
    maxTvl,
    minVolume,
    maxVolume,
    minApy,
    maxApy,
    minCreationDate,
    maxCreationDate,
    sortBy,
    sortDirection,
  }: PoolListParams) =>
    ({
      name: 'listPools',
      chainId,
      page,
      pageSize,
      activePoolsFilter,
      searchString,
      poolType,
      minTvl,
      maxTvl,
      minVolume,
      maxVolume,
      minApy,
      maxApy,
      minCreationDate,
      maxCreationDate,
      sortBy,
      sortDirection,
    }) as const,
  queryFn: async ({ pageSize, activePoolsFilter, ...params }: PoolListQuery, options) => {
    const poolList = await listPools(
      { ...(activePoolsFilter ? applyActivePoolsFilter(params) : params), pagination: pageSize },
      options,
    )

    return { ...poolList, pageCount: getPageCount(poolList.count, poolList.pagination) }
  },
  validationSuite: pricesApiChainIdValidationSuite,
  category: 'dex.pools',
  // We want this to prevent a layout shift with skeleton rows when navigating pages.
  keepPreviousData: (previous, current) => previous.chainId === current.chainId,
})

export const { useQuery: usePoolChains, reset: resetPoolChains } = queryFactory({
  queryKey: () => ({ name: 'listPoolChains' }) as const,
  queryFn: (_, options) => listPoolChains(options),
  validationSuite: EmptyValidationSuite,
  category: 'dex.network',
})

export const { useQuery: useLitePoolChains, reset: resetLitePoolChains } = queryFactory({
  queryKey: () => ({ name: 'listLitePoolChains', version: 2 }) as const,
  queryFn: (_, options) => listLitePoolChains(options),
  validationSuite: EmptyValidationSuite,
  category: 'dex.network',
})
