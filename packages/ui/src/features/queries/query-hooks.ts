import { uniqBy } from 'lodash'
import { zip } from '@primitives/array.utils'
import { fromEntries } from '@primitives/objects.utils'
import {
  type AnyUseQueryOptions,
  type DefaultError,
  hashKey,
  type QueriesOptions as TanstackQueriesOptions,
  type QueriesResults,
  type QueryKey,
  useQueries as useTanstackQueries,
  useQuery as useTanstackQuery,
  type UseQueryOptions as TanstackQueryOptions,
  type WithRequired,
} from '@tanstack/react-query'

export type DependencyOptions = WithRequired<AnyUseQueryOptions, 'queryFn'>

export type QueryOptions<
  TQueryFnData = unknown,
  TError = DefaultError,
  TData = TQueryFnData,
  TKey extends QueryKey = QueryKey,
> = TanstackQueryOptions<TQueryFnData, TError, TData, TKey> & { dependencies?: () => readonly DependencyOptions[] }

type QueriesOptions<T extends unknown[], TCombinedResult = QueriesResults<T>> = Parameters<
  typeof useTanstackQueries<T, TCombinedResult>
>[0]

/** Observe cached data without fetching or carrying placeholder data across dependency keys. **/
const observeDependency = (options: DependencyOptions) => ({ ...options, enabled: false, placeholderData: undefined })
const dependencyHash = (d: { queryKey: QueryKey }) => hashKey(d.queryKey)

export function useQuery<
  TQueryFnData = unknown,
  TError = DefaultError,
  TData = TQueryFnData,
  TKey extends QueryKey = QueryKey,
>({ dependencies, enabled, ...options }: QueryOptions<TQueryFnData, TError, TData, TKey>) {
  const ready = useTanstackQueries({
    queries: dependencies?.().map(observeDependency) ?? [],
    combine: results => results.every(result => result.data !== undefined),
  })
  return useTanstackQuery({ ...options, enabled: ready && enabled })
}

/** Observe prerequisites and enable each query independently. */
export function useQueries<T extends unknown[], TCombinedResult = QueriesResults<T>>({
  queries,
  ...options
}: QueriesOptions<T, TCombinedResult>) {
  const queryOptions = queries as readonly QueryOptions[]
  const groups = queryOptions.map(({ dependencies }) => dependencies?.() ?? [])
  const dependencies = uniqBy(groups.flat(), dependencyHash)
  const ready = useTanstackQueries({
    queries: dependencies.map(observeDependency),
    combine: results =>
      fromEntries(zip(dependencies, results).map(([dep, result]) => [dependencyHash(dep), result.data !== undefined])),
  })
  return useTanstackQueries<T, TCombinedResult>({
    ...options,
    queries: zip(queryOptions, groups).map(([{ enabled, ...options }, deps]) => ({
      ...options,
      enabled: deps.every(dep => ready[dependencyHash(dep)]) && enabled,
    })) as TanstackQueriesOptions<T>,
  })
}
