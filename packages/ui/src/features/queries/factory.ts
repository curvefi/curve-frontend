import { isUndefined, omitBy } from 'lodash'
import type { Suite } from 'vest'
import { CB } from 'vest-utils'
import { FetchError } from '@primitives/fetch.utils'
import { fromEntries, isEmpty, maybe, notFalsy, type Nullish, objectKeys } from '@primitives/objects.utils'
import {
  type DefaultError,
  keepPreviousData as keepPreviousDataTanstack,
  type QueryExecuteOptions,
  QueryFunctionContext,
  type WithRequired,
} from '@tanstack/react-query'
import { getErrorMessage } from '@ui/features/errors/errors.util'
import { QUERY_CATEGORIES, type QueryCategory } from '@ui/features/queries/query-categories'
import { queryClient } from '@ui/features/queries/query-client'
import { type DependencyOptions, type QueryOptions, useQuery } from '@ui/features/queries/query-hooks'
import { type DeepPartial, type FieldsOrQueries, toQuery, toValue } from '@ui/features/queries/util'
import { logError, logQuery, logSuccess } from '@ui/lib/logging'
import { formatTimeDiff } from '@ui/lib/time'
import { validate } from '@ui/lib/validation/lib'
import { FieldName, type FieldsOf } from '@ui/lib/validation/types'

/** Make sure we only use simple types for query keys, safe for caching and logging. */
type QueryKeyItem = string | number | boolean | Nullish | readonly QueryKeyItem[]

/** Scope and query-specific properties identifying a query. */
export type QueryKeyObject = Readonly<Record<string, QueryKeyItem> & { name: string; version?: number }>

/** The one-object key shape passed to TanStack Query. */
type InternalQueryKey<TKey extends QueryKeyObject = QueryKeyObject> = readonly [TKey]

/** Specific class of errors thrown from inside queryFn to skip query retries on failure */
export class NoRetryError extends Error {
  constructor(message: string) {
    super(message)
  }

  /**
   * When we receive 404's from t
   * @param run
   */
  static async catch404<T>(run: () => Promise<T>) {
    try {
      return await run()
    } catch (error) {
      if (error instanceof FetchError && error.status === 404) {
        throw new NoRetryError(error.message)
      }
      throw error
    }
  }
}

const NO_RETRY_STATUSES = [401, 403, 404]

export const shouldRetryQuery = (failureCount: number, error: Error) =>
  !(error instanceof NoRetryError) && // Don't retry queries specifically marked as such
  !(error instanceof FetchError && NO_RETRY_STATUSES.includes(error.status)) && // Or such FetchErrors (from @curvefi/primitives)
  failureCount < 3

export type QueryFnOptions = { signal: AbortSignal }

async function runQuery<TData, TQuery>(
  context: QueryFunctionContext<InternalQueryKey>,
  queryFn: (params: TQuery, options: QueryFnOptions) => Promise<TData>,
  disableLog: true | undefined,
) {
  const { queryKey } = context
  try {
    const start = new Date()
    if (!disableLog) logQuery(queryKey)
    const data = await queryFn(queryKey[0] as TQuery, context)
    if (!disableLog) logSuccess(queryKey, formatTimeDiff(start), notFalsy(data))
    return data
  } catch (error) {
    logError(queryKey, error, getErrorMessage(error))
    throw error
  }
}

const unwrapFields = <T extends object>(params: FieldsOrQueries<T>): T =>
  fromEntries(objectKeys(params).map(key => [key, toValue(params[key])])) as T

export function queryFactory<
  TQuery extends object,
  const TKey extends QueryKeyObject,
  TData,
  TParams extends FieldsOf<DeepPartial<TQuery>> = FieldsOf<TQuery>,
  TField extends string = FieldName<TQuery>,
  TCallback extends CB = CB<TQuery, TField[]>,
>({
  queryFn: query,
  queryKey,
  category,
  validationSuite,
  dependencies,
  disableLog,
  keepPreviousData,
  ...options
}: {
  queryKey: (params: TParams) => TKey
  validationSuite: Suite<TField, string, TCallback>
  queryFn: (params: TQuery, options: QueryFnOptions) => Promise<TData>
  category: QueryCategory
  dependencies?: (params: TParams) => readonly DependencyOptions[]
  refetchOnWindowFocus?: 'always'
  refetchOnMount?: 'always'
  disableLog?: true
  keepPreviousData?: boolean | ((previous: TKey, current: TKey) => boolean)
}) {
  type TQueryKey = InternalQueryKey<TKey>

  const internalKey = (params: TParams): TQueryKey => [queryKey(params)]

  // declaring the queryFn outside getQueryOptions fixes a lint issue since we depend on query and disableLog
  const queryFn = async (context: QueryFunctionContext<TQueryKey>) => await runQuery(context, query, disableLog)

  const getQueryOptions = (
    fields: FieldsOrQueries<TParams>,
    enabled = true,
  ): WithRequired<QueryOptions<TData, DefaultError, TData, TQueryKey>, 'queryFn'> => {
    const params = unwrapFields<TParams>(fields)
    return {
      ...QUERY_CATEGORIES[category],
      queryKey: internalKey(params),
      queryFn,
      enabled: enabled && isEmpty(validate<TParams, typeof validationSuite>(validationSuite, params)),
      dependencies: maybe(dependencies, deps => () => deps(params)),
      retry: shouldRetryQuery,
      ...(keepPreviousData && {
        placeholderData:
          typeof keepPreviousData === 'function'
            ? (prevData, prevQuery) =>
                // We use query keys by passing a single object as the first and only item in the query key array, hence queryKey[0].
                prevQuery && keepPreviousData(prevQuery.queryKey[0], queryKey(params)) ? prevData : undefined
            : keepPreviousDataTanstack,
      }),
      ...options,
    }
  }

  return {
    getQueryOptions,
    getQueryData: (params: TParams): TData | undefined => queryClient.getQueryData(internalKey(params)),
    setQueryData: (params: TParams, data: TData) => queryClient.setQueryData<TData>(internalKey(params), data),
    fetchQuery: (
      params: FieldsOrQueries<TParams>,
      options?: Partial<QueryExecuteOptions<TData, DefaultError, TData, TData, TQueryKey>>,
    ) => queryClient.query<TData, DefaultError, TData, TData, TQueryKey>({ ...getQueryOptions(params), ...options }),
    /**
     * Function that is like fetchQuery, but sets staleTime to 0 to ensure fresh data is fetched.
     * Primary use case is for Zustand stores where want to both use queries and ensure freshness.
     * I suspect this will be the only case, and once Zustand refactoring to Tanstack is complete, we may delete this.
     */
    refetchQuery: (params: FieldsOrQueries<TParams>) =>
      queryClient.query<TData, DefaultError, TData, TData, TQueryKey>({
        ...getQueryOptions(params),
        ...options,
        staleTime: 0,
      }),
    /**
     * Validates unwrapped input data; validation failures disable fetching without becoming query errors.
     * Input loading propagates; It is only ignored if this query is manually disabled.
     * Input errors are not propagated; callers must handle them separately (for now).
     */
    useQuery: (params: FieldsOrQueries<TParams>, enabled?: boolean) => {
      const s = useQuery(getQueryOptions(params, enabled))
      s.isLoading ||= enabled !== false && Object.values(params).some(p => toQuery(p).isLoading)
      return s
    },
    /** Invalidates cached queries. Partial invalidation omits undefined key fields to match all their values. */
    invalidate: (params: TParams, { partial = false } = {}) =>
      queryClient.invalidateQueries({
        queryKey: partial ? [omitBy(queryKey(params), isUndefined)] : internalKey(params),
      }),
    /** Removes all the cached data for the query **/
    reset: (params: TParams) => queryClient.resetQueries({ queryKey: internalKey(params) }),
  } as const
}
