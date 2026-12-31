import { useMemo } from 'react'
import { fromEntries, type Nullish, objectKeys } from '@primitives/objects.utils'
import type { UseQueryResult } from '@tanstack/react-query'
import { type QueryOptions } from '@ui/features/queries/query-hooks'

export type Range<T> = [T, T]

/**
 * Creates a deep partial type that makes all properties optional recursively,
 * while preserving function types as-is
 *
 * @template T - The type to make deeply partial
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? (T[P] extends (...args: never[]) => unknown ? T[P] : DeepPartial<T[P]>) : T[P]
}

/**
 * A utility type that makes specific properties of a type optional while keeping all other properties required.
 *
 * @template T - The original type to modify
 * @template K - The keys from T that should be made optional
 *
 * @example
 * ```typescript
 * interface User {
 *   id: string;
 *   name: string;
 *   email: string;
 * }
 *
 * // Make 'email' optional
 * type UserWithOptionalEmail = MakeOptional<User, 'email'>;
 * // Result: { id: string; name: string; email?: string }
 *
 * // Make multiple properties optional
 * type UserWithOptionalFields = MakeOptional<User, 'name' | 'email'>;
 * // Result: { id: string; name?: string; email?: string }
 * ```
 */
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>

export type MakeRequired<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> }

/** Allows undefined values for selected fields while keeping their keys required. */
export type AllowUndefined<T, K extends keyof T = keyof T> = Omit<T, K> & { [P in K]: T[P] | undefined }

/**
 * A generic type representing the result of a query operation.
 * @template T - The type of the data returned by the query.
 */
export type Query<T> = Pick<UseQueryResult<T>, 'data' | 'isLoading' | 'error'>

/** Branded {@link Query} to enforce it's been wrapped with `q()` or `mapQuery()`, stripping it of unserializable properties and reduce re-renders. */
export type QueryProp<T> = Query<T> & { readonly __brand: 'QueryProp' }
export type QueryOrValue<T> = QueryProp<T> | T

// todo: make all fields required
export type FieldsOrQueries<T extends object> = { [K in keyof T as Extract<K, string>]?: QueryOrValue<T[K]> | Nullish }

/**
 * Helper to extract only the relevant fields from a UseQueryResult into the Query type.
 * This is necessary because passing UseQueryResult to any react component will crash the rendering due to
 * react trying to serialize the react-query proxy object.
 */
export const q = <T>({ data, isLoading, error }: Query<T>) => ({ data, isLoading, error }) as QueryProp<T>

/** Extracts the data type from a query hook, preserving nullable results. */
export type QueryData<TQuery> = TQuery extends (...args: never[]) => Query<infer TData> ? TData : never

/** Extracts the data type from query hook options */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type QueryOptionsData<T> = T extends QueryOptions<infer TData, any, any, any> ? TData : never

/**
 * Prefers non-null data without an error, then any non-null data, loading, an error, null, and finally the first query.
 * Within each priority, returns the first matching query unchanged.
 */
export const fallbackQ = <const TQueries extends readonly QueryProp<unknown>[]>(...queries: TQueries) =>
  (queries.find(q => q.data != null && !q.error) ??
    queries.find(q => q.data != null) ??
    queries.find(q => q.isLoading) ??
    queries.find(q => q.error) ??
    queries.find(q => q.data === null) ??
    queries[0]) as QueryProp<TQueries[number]['data']>

/** The future query, or the current one while the future query is idle (disabled, e.g. empty inputs) */
export const futureOrCurrentQ = <T>(future: QueryProp<T>, current: QueryProp<T>) =>
  future.data === undefined && !future.isLoading && !future.error ? current : future

/**
 * Maps a Query type to extract partial data from it.
 * Preserves error and loading states while transforming the data.
 */
export const mapQuery = <TSource, TResult>(
  { data, isLoading, error }: Query<TSource>,
  selector: (data: TSource) => TResult | undefined,
) =>
  q({
    isLoading,
    // eslint-disable-next-line local/use-maybe-pattern -- queries may return null, but not undefined
    data: data === undefined ? undefined : selector(data),
    error,
  })

/** Creates a QueryProp constant data, no loading or error state. */
export const constQ = <T>(data: T) => q({ data, isLoading: false, error: null })

/**
 * Creates a fake query that assumes the data is loading when null or undefined.
 * Avoid this when possible, prefer real queries instead!
 **/
export const loadingQ = <T>(data: T | undefined) => q({ data, isLoading: data == null, error: null })

/**
 * A disabled query without any data. ActionInfo currently requires a query and doesn't accept undefined.
 * TODO: Get rid of this and create `type MaybeQuery<T> = T | QueryProp<T>`
 */
export const DISABLED_Q = constQ(undefined)

/** Hook similar to mapQuery for queries that need memoization */
export const useMappedQuery = <TSource, TResult>(
  { isLoading, error, data }: Query<TSource>,
  selector: (data: TSource) => TResult,
) => useMemo(() => mapQuery({ isLoading, data, error }, selector), [data, selector, isLoading, error])

/** a list of keys for query objects, i.e., data, isLoading, error */
const queryObjectKeys = objectKeys(DISABLED_Q)

/** Checks if a value is a query. */
const isQuery = <T>(value: unknown): value is Query<T> =>
  value != null && typeof value === 'object' && queryObjectKeys.every(key => key in value)

export const toQuery = <T>(
  value: QueryOrValue<T>,
  { isLoading = false, error = null }: { isLoading?: boolean; error?: Error | null } = {},
) => (isQuery(value) ? value : q({ data: value, isLoading, error }))

export const toValue = <T>(value: QueryOrValue<T>) => (isQuery<T>(value) ? value.data : value)

export const unwrapFields = <T extends object>(params: FieldsOrQueries<T>): T =>
  fromEntries(objectKeys(params).map(key => [key, toValue(params[key])])) as T
