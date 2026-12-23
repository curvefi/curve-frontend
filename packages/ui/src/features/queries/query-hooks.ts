import { noop } from 'lodash'
import { useSyncExternalStore } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { zip } from '@primitives/array.utils'
import {
  type DefaultError,
  hashKey,
  notifyManager,
  type QueriesOptions as TanstackQueriesOptions,
  type QueriesResults,
  type QueryKey,
  useQueries as useTanstackQueries,
  useQuery as useTanstackQuery,
  useQueryClient,
  type UseQueryOptions as TanstackQueryOptions,
} from '@tanstack/react-query'
import type { QueryKeyObject } from '@ui/features/queries/factory'
import { useShallowData } from '@ui/hooks/useShallowData'

export type QueryOptions<
  TQueryFnData = unknown,
  TError = DefaultError,
  TData = TQueryFnData,
  TKey extends QueryKey = QueryKey,
> = TanstackQueryOptions<TQueryFnData, TError, TData, TKey> & { dependencies?: () => readonly QueryKeyObject[] }

type QueriesOptions<T extends unknown[], TCombinedResult = QueriesResults<T>> = Parameters<
  typeof useTanstackQueries<T, TCombinedResult>
>[0]

/** Read the cache directly. A disabled observer without a queryFn can overwrite the function used by retries. */
function useDependencyReadiness(dependencies: (readonly QueryKeyObject[] | undefined)[]) {
  const cache = useQueryClient().getQueryCache()
  const groups = dependencies.map(keys => keys?.map(key => hashKey([key])) ?? [])
  const hashes = useShallowData(new Set(groups.flat()))
  return useSyncExternalStore(
    (onChange: () => void) => {
      if (!hashes.size) return noop
      const notify = notifyManager.batchCalls(onChange)
      return cache.subscribe(
        ({ type, query }) =>
          (type === 'added' || type === 'updated' || type === 'removed') && hashes.has(query.queryHash) && notify(),
      )
    },
    useShallow<void, boolean[]>(() =>
      groups.map(group => group.every(hash => cache.get(hash)?.state.data !== undefined)),
    ),
  )
}

export function useQuery<
  TQueryFnData = unknown,
  TError = DefaultError,
  TData = TQueryFnData,
  TKey extends QueryKey = QueryKey,
>({ dependencies, enabled, ...options }: QueryOptions<TQueryFnData, TError, TData, TKey>) {
  const [ready] = useDependencyReadiness([dependencies?.()])
  return useTanstackQuery({ ...options, enabled: ready && enabled })
}

/** Observe prerequisites and enable each query independently. */
export function useQueries<T extends unknown[], TCombinedResult = QueriesResults<T>>({
  queries,
  ...options
}: QueriesOptions<T, TCombinedResult>) {
  const queryOptions = queries as readonly QueryOptions[]
  const ready = useDependencyReadiness(queryOptions.map(({ dependencies }) => dependencies?.()))
  return useTanstackQueries<T, TCombinedResult>({
    ...options,
    queries: zip(queryOptions, ready).map(([{ enabled, ...options }, isReady]) => ({
      ...options,
      enabled: isReady && enabled,
    })) as TanstackQueriesOptions<T>,
  })
}
