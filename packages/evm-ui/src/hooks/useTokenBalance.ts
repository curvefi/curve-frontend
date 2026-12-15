import { chunk } from 'lodash'
import { useCallback, useMemo } from 'react'
import { type Address, erc20Abi, ethAddress, formatUnits, isAddressEqual } from 'viem'
import { useBalance, useConfig, useReadContracts } from 'wagmi'
import type { ChainQuery, UserChainParams, UserQuery } from '@evm-ui/queries/query-types'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { tokenValidationGroup } from '@evm-ui/queries/validation/token-validation'
import { uniqAddresses } from '@evm-ui/utils'
import { zip } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { isEmpty } from '@primitives/objects.utils'
import { DEFAULT_DECIMALS } from '@primitives/units.util'
import type { QueriesOptions } from '@tanstack/react-query'
import { combineQueriesToObject } from '@ui/features/queries/combine'
import { QUERY_CATEGORIES } from '@ui/features/queries/query-categories'
import { queryClient } from '@ui/features/queries/query-client'
import { useQueries } from '@ui/features/queries/query-hooks'
import type { Query } from '@ui/features/queries/util'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { createValidationSuite, validate } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'
import type { Config, GetBalanceReturnType, ReadContractsReturnType } from '@wagmi/core'
import { multicall } from '@wagmi/core'
import { getBalanceQueryOptions, readContractsQueryOptions } from '@wagmi/core/query'

type TokenQuery = { tokenAddress: Address }
type TokenBalanceQuery = ChainQuery & UserQuery & TokenQuery

const tokenBalanceValidationSuite = createValidationSuite((params: FieldsOf<TokenBalanceQuery>) => {
  tokenValidationGroup(params)
  userAddressValidationGroup(params)
})

const tokenBalancesValidationSuite = createValidationSuite((params: UserChainParams) => {
  chainValidationGroup(params)
  userAddressValidationGroup(params)
})

const isValidTokenBalance = (params: FieldsOf<TokenBalanceQuery>): params is TokenBalanceQuery =>
  isEmpty(validate(tokenBalanceValidationSuite, params))

/** Convert user collateral from GetBalanceReturnType to number */
const convertBalance = ({ value, decimals }: Partial<GetBalanceReturnType>) =>
  formatUnits(value ?? 0n, decimals ?? DEFAULT_DECIMALS) as Decimal

/** Create query options for native token balance */
const getNativeBalanceQueryOptions = (config: Config, { chainId, userAddress }: ChainQuery & UserQuery) =>
  getBalanceQueryOptions(config, { chainId, address: userAddress })

/** Create query contracts for ERC-20 token balance and decimals */
const getERC20QueryContracts = ({ chainId, userAddress, tokenAddress }: TokenBalanceQuery) =>
  [
    { chainId, address: tokenAddress, abi: erc20Abi, functionName: 'balanceOf', args: [userAddress] },
    { chainId, address: tokenAddress, abi: erc20Abi, functionName: 'decimals' },
  ] as const

type ERC20ReadResult = ReadContractsReturnType<ReturnType<typeof getERC20QueryContracts>>

/**
 * Parse ERC-20 multicall results, throwing if balanceOf fails but defaulting decimals to 18.
 * Some tokens don't implement decimals() (e.g., 3CRV gauge tokens), so we gracefully handle that.
 *
 * @throws When balanceOf call fails - this propagates correctly in:
 *   - `fetchTokenBalance`: thrown in `.then()` rejects the promise
 *   - `useTokenBalances`: thrown in `select` causes TanStack Query to set error state
 *
 * @remarks Not used in `useTokenBalance` hook - it manually extracts errors from the result
 * because throwing outside of `select` would crash the component instead of setting error state.
 */
const parseERC20Results = ([balance, decimals]: ERC20ReadResult) => {
  if (balance.status === 'failure') throw balance.error
  return { value: balance.result, decimals: decimals.status === 'success' ? decimals.result : DEFAULT_DECIMALS }
}

/** In the Curve ecosystem all native chain gas tokens are the 0xeee...eee address */
const isNative = ({ tokenAddress }: TokenQuery) => isAddressEqual(tokenAddress, ethAddress)

/** Imperatively fetch token balance. Uses a staletime of 0 to always be guaranteed of a fresh result. */
export const fetchTokenBalance = async (config: Config, query: TokenBalanceQuery) =>
  isNative(query)
    ? await queryClient
        .query({ ...getNativeBalanceQueryOptions(config, query), staleTime: 0 })
        .then(balance => convertBalance({ value: balance.value, decimals: balance.decimals }))
    : await queryClient
        .query({ ...readContractsQueryOptions(config, { contracts: getERC20QueryContracts(query) }), staleTime: 0 })
        .then(results => convertBalance(parseERC20Results(results)))

/** Invalidate a specific token balance query  */
const invalidateTokenBalance = (config: Config, query: TokenBalanceQuery) => {
  const { queryKey } = isNative(query)
    ? getNativeBalanceQueryOptions(config, query)
    : readContractsQueryOptions(config, { contracts: getERC20QueryContracts(query) })

  return queryClient.invalidateQueries({ queryKey, exact: true })
}

/** Invalidate a set of token balances for the same user and chain. */
export const invalidateTokenBalances = async (
  config: Config,
  { chainId, userAddress, tokenAddresses }: ChainQuery & UserQuery & { tokenAddresses: Address[] },
) =>
  await Promise.all(
    uniqAddresses(tokenAddresses).map(tokenAddress =>
      invalidateTokenBalance(config, { chainId, userAddress, tokenAddress }),
    ),
  )

/**
 * Fetch the balance of a single token (native or ERC-20).
 *
 * @remarks Uses `allowFailure: true` for ERC-20 to handle tokens without `decimals()` (e.g., old MKR, gauge tokens).
 * Unlike `useTokenBalances`, this hook cannot use `parseERC20Results` because throwing outside of a `select`
 * function would crash the component. Instead, errors are manually extracted from the multicall result.
 */
export function useTokenBalance(params: FieldsOf<TokenBalanceQuery>, enabled?: boolean) {
  const { tokenAddress } = params
  const isValid = isValidTokenBalance(params)
  const isNativeToken = tokenAddress != null && isNative({ tokenAddress })

  const nativeBalance = useBalance({
    ...(isValid ? { chainId: params.chainId, address: params.userAddress } : {}),
    query: { enabled: isValid && isNativeToken && enabled, ...QUERY_CATEGORIES['global.tokenBalance'] },
  })

  // Spreading with ...readContractsQueryOptions() breaks Typescript's type inference, so we have to settle with the
  // least common denominator that does *not* cause type  inference issues, which is getERC20QueryContracts.
  const erc20Balance = useReadContracts({
    contracts: isValid ? getERC20QueryContracts(params) : undefined,
    query: { enabled: isValid && !isNativeToken && enabled, ...QUERY_CATEGORIES['global.tokenBalance'] },
  })

  if (isNativeToken) {
    return {
      data: nativeBalance.data && convertBalance(nativeBalance.data),
      error: nativeBalance.error,
      isLoading: nativeBalance.isLoading,
      isFetched: nativeBalance.isFetched,
      refetch: nativeBalance.refetch,
    }
  }

  // Manually extract balanceOf error since we can't use parseERC20Results (throwing here would cause a crash)
  const [balance, decimals] = erc20Balance.data ?? []

  return {
    data:
      balance?.status === 'success'
        ? convertBalance({ value: balance.result, decimals: decimals?.result ?? DEFAULT_DECIMALS })
        : undefined,
    error: erc20Balance.error ?? (balance?.status === 'failure' ? balance.error : null),
    isLoading: erc20Balance.isLoading,
    isFetched: erc20Balance.isFetched,
    refetch: erc20Balance.refetch,
  }
}

/** Get query options for a token balance (handles both native and ERC-20) */
const getTokenBalanceQueryOptions = (config: Config, query: TokenBalanceQuery) =>
  isNative(query)
    ? { ...getNativeBalanceQueryOptions(config, query), select: (data: GetBalanceReturnType) => convertBalance(data) }
    : {
        ...readContractsQueryOptions(config, { contracts: getERC20QueryContracts(query) }),
        select: (data: ERC20ReadResult) => convertBalance(parseERC20Results(data)),
      }

/**
 * Hook to fetch balances for multiple tokens (native and ERC-20).
 * @remark
 *   Uses `staleTime` for caching but **no auto-refresh** (`refetchInterval`)
 *   to prevent performance issues with large token lists (e.g., token selector modal)
 */
export function useTokenBalances(
  { chainId, userAddress, tokenAddresses = [] }: FieldsOf<ChainQuery & UserQuery> & { tokenAddresses?: Address[] },
  enabled?: boolean,
) {
  const config = useConfig()

  const isEnabled = isEmpty(validate(tokenBalancesValidationSuite, { chainId, userAddress })) && enabled
  const uniqueAddresses = useMemo(() => uniqAddresses(tokenAddresses), [tokenAddresses])

  return useQueries({
    queries: useMemo(
      () =>
        uniqueAddresses.map(tokenAddress => ({
          ...getTokenBalanceQueryOptions(config, { chainId: chainId!, userAddress: userAddress!, tokenAddress }),
          ...QUERY_CATEGORIES['global.tokenBalances'],
          enabled: isEnabled,
          /**
           * Only re-render when data or error changes, not on metadata updates (e.g., fetchStatus, dataUpdatedAt).
           * This prevents 1000+ re-renders when many queries resolve in quick succession, like on userAddress or
           * chainId change with a new call to prefetchTokenBalances. If a 1000 tokens update, they all get a new
           * `updatedAt` despite the balance still being zero. We only want re-renders when balances actually change.
           */
          notifyOnChangeProps: ['data', 'error'] as const,
        })) as QueriesOptions<[ReturnType<typeof getTokenBalanceQueryOptions>]>[0][],
      [config, chainId, userAddress, uniqueAddresses, isEnabled],
    ),
    combine: useCallback(
      (results: Query<unknown>[]) => combineQueriesToObject<Decimal>(results as Query<Decimal>[], uniqueAddresses),
      [uniqueAddresses],
    ),
  })
}

/**
 * Prefetch balances for multiple tokens into the query cache via a single multicall.
 *
 * We call Wagmi's `multicall` directly instead of `prefetchQuery` per token because
 * Wagmi only batches calls within a single `readContracts` invocation into one `eth_call`.
 * Separate `prefetchQuery` calls each produce their own multicall, even when fired in rapid
 * succession within Viem's batch window. In other words, it batches with multicall, but not
 * efficiently to the extent that we need. By flattening all token contracts (balanceOf + decimals)
 * into one `multicall`, we guarantee minimal RPC round-trips — which matters for 1000+ tokens
 * on rate-limited public RPCs.
 */
export const prefetchTokenBalances = async (
  config: Config,
  { chainId, userAddress, tokenAddresses }: ChainQuery & UserQuery & { tokenAddresses: Address[] },
) => {
  const uniqueAddresses = uniqAddresses(tokenAddresses)

  const erc20Addresses = uniqueAddresses.filter(tokenAddress => !isNative({ tokenAddress }))

  // Prefetch native balance individually (can't be multicalled as it uses wagmi's useBalance, and it's one address anyway)
  if (uniqueAddresses.find(tokenAddress => isNative({ tokenAddress }))) {
    const options = getNativeBalanceQueryOptions(config, { chainId, userAddress })
    await queryClient.query({ ...options, ...QUERY_CATEGORIES['global.tokenBalances'] })
  }

  // Batch all ERC-20 tokens into a single multicall, then seed individual cache entries.
  // Wagmi config handles multicall batching by batchSize under the hood (defaults to 1_024 bytes)
  if (!erc20Addresses.length) return

  const tokenContracts = erc20Addresses.map(tokenAddress =>
    getERC20QueryContracts({ chainId, userAddress, tokenAddress }),
  )
  const results = await multicall(config, { chainId, contracts: tokenContracts.flat() })
  const updatedAt = Date.now()

  // Only seed new entries for non-zero balances to limit persistence work, except if they were previously populated and should now be set to zero.
  zip(tokenContracts, chunk(results, 2))
    .map(([contracts, tokenResults]) => [readContractsQueryOptions(config, { contracts }), tokenResults] as const)
    .filter(
      ([{ queryKey }, tokenResults]) =>
        tokenResults?.[0].result || queryClient.getQueryData<typeof tokenResults>(queryKey)?.[0].result,
    )
    .forEach(([{ queryKey }, tokenResults]) => queryClient.setQueryData(queryKey, tokenResults, { updatedAt }))
}
