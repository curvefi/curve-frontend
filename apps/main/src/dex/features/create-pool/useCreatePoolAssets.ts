import { uniq } from 'lodash'
import { getOracleRateQueryOptions } from '@/dex/queries/create-pool/oracle-rate.query'
import { useVaultProbes, useVaultRates } from '@/dex/queries/create-pool/vault-rate.query'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import { fetchTokenDecimalsOptions } from '@evm-ui/queries/token-decimals.query'
import { type TokenUsdRates, useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import { type Address, isAddressEqual } from '@primitives/address.utils'
import { zip } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { DEFAULT_DECIMALS, maybe, notFalsy } from '@primitives/objects.utils'
import {
  createPoolAssetChoiceField,
  createPoolOracleAddressField,
  createPoolOracleMethodField,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolInputs, CreatePoolToken, PoolAssetChoice, PoolAssetType } from '@ui/features/create-pool/types'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { combineQueries, combineQueriesToObject } from '@ui/features/queries/combine'
import { useQueries } from '@ui/features/queries/query-hooks'
import { constQ, mapQuery } from '@ui/features/queries/util'
import { decimal, fromWei } from '@ui/lib/decimal'
import { getAssetSuggestion } from './asset-suggestions'
import { getRelativePrice } from './create-pool.utils'
import type { CreatePoolContext } from './types'

type Asset = ReturnType<typeof getTokenConfig>

/** Fetches USD prices for all pool types and adds asset types and conversion rates to Stableswap tokens. */
export function useCreatePoolAssets(
  inputs: FormValues<CreatePoolInputs, CreatePoolContext>,
  tokens: (CreatePoolToken | undefined)[],
  tokenAddresses: Address[],
  enabled: boolean | undefined,
) {
  const { chainId, addLiquidity, basePool_1 } = inputs.params
  const probes = useVaultProbes(chainId, tokens, enabled)
  const base = usePoolParameters({ chainId, poolAddress: basePool_1?.address }, addLiquidity && enabled)

  const assets = tokens.map((token, index) =>
    getTokenConfig({
      token,
      suggestion: getAssetSuggestion(chainId, tokens, index),
      choice: inputs.values[createPoolAssetChoiceField(index)],
      oracleAddress: inputs.params[createPoolOracleAddressField(index)],
      oracleMethod: inputs.params[createPoolOracleMethodField(index)],
      enabled,
      base,
      probes,
    }),
  )

  const vaultRates = useVaultRates(chainId, notFalsy(...assets.map(asset => asset.vault)))
  const oracles = useOracleRates(chainId, notFalsy(...assets.map(asset => asset.oracle)))
  const prices = useTokenUsdRates({ chainId, tokenAddresses: [...tokenAddresses, ...oracles.quotes] })

  return { prices, tokens: assets.map(asset => applyAssetRate(asset, { vaultRates, oracles, prices })) }
}

function useOracleRates(chainId: number, oracles: NonNullable<Asset['oracle']>[]) {
  const rates = useQueries({
    queries: oracles.map(({ oracleAddress, oracleMethod }) =>
      getOracleRateQueryOptions({ chainId, oracleAddress, oracleMethod }),
    ),
  })

  const oracleRates = new Map(zip(oracles, rates))
  const addresses = uniq(notFalsy(...oracles.map(oracle => oracleRates.get(oracle)?.data && oracle.oracleAddress)))
  const decimals = useQueries({
    queries: addresses.map(tokenAddress => fetchTokenDecimalsOptions({ chainId, tokenAddress })),
    combine: results => combineQueriesToObject(results, addresses),
  })
  return { rates: oracleRates, decimals, quotes: notFalsy(...oracles.map(o => o.suggestion?.quoteAddress)) }
}

/** Adds the config object to the token, and conditionally adds stableswap, oracle, vault and ERC-4626 data */
function getTokenConfig({
  token,
  suggestion,
  choice,
  oracleAddress,
  oracleMethod,
  enabled,
  base,
  probes,
}: {
  token: CreatePoolToken | undefined
  suggestion: ReturnType<typeof getAssetSuggestion>
  choice: PoolAssetChoice | undefined
  oracleAddress: Address | undefined
  oracleMethod: string | undefined
  enabled?: boolean
  base: ReturnType<typeof usePoolParameters>
  probes: ReturnType<typeof useVaultProbes>
}) {
  if (enabled === false || !token) return { token }
  if (token.basePool) {
    return {
      token: {
        ...token,
        stableswap: {
          type: constQ<PoolAssetType>('basePool'),
          rate: mapQuery(base, data => decimal(data.virtualPrice)),
          detected: false,
          canChangeAssetType: false,
          oracleApproved: undefined,
          isErc4626: undefined,
          oracleDecimals: undefined,
        },
      },
    }
  }

  const probe = probes[token.address]
  const canChangeAssetType = suggestion?.type !== 'standard' || !suggestion.locked
  const selected = canChangeAssetType ? (choice ?? suggestion?.type) : 'standard'
  const type = selected
    ? constQ<PoolAssetChoice>(selected)
    : mapQuery(probe, ({ isErc4626 }): PoolAssetChoice => (isErc4626 ? 'vault' : 'standard'))
  const config = {
    type,
    canChangeAssetType,
    detected: !choice && !!type.data && type.data !== 'standard',
    isErc4626: canChangeAssetType ? mapQuery(probe, data => data.isErc4626) : undefined,
  }
  switch (type.data) {
    case 'vault':
      return {
        token,
        config,
        vault: { tokenAddress: token.address, decimals: token.decimals, assetAddress: probe.data?.assetAddress },
      }
    case 'oracle': {
      const preset = suggestion?.oracle
      const matches = preset && isAddressEqual(preset.address, oracleAddress) && preset.method === oracleMethod
      return { token, config, oracle: { oracleAddress, oracleMethod, suggestion: matches ? preset : undefined } }
    }
    case 'standard':
    case 'rebasing':
    case undefined:
      return { token, config }
  }
}

function applyAssetRate(
  { token, config, vault, oracle }: Asset,
  {
    vaultRates,
    oracles,
    prices,
  }: {
    vaultRates: ReturnType<typeof useVaultRates>
    oracles: ReturnType<typeof useOracleRates>
    prices: TokenUsdRates
  },
): CreatePoolToken | undefined {
  if (!config) return token
  if (!oracle) {
    // Mapping the 1:1 rate from the type preserves the probe's loading and error states.
    const rate = vault ? vaultRates[vault.tokenAddress] : mapQuery(config.type, (): Decimal => '1')
    return { ...token, stableswap: { ...config, rate, oracleDecimals: undefined, oracleApproved: undefined } }
  }

  const { suggestion, oracleAddress } = oracle
  const price = prices[token.address]
  const decimals = maybe(oracleAddress, address => oracles.decimals[address])
  return {
    ...token,
    stableswap: {
      ...config,
      oracleApproved: maybe(suggestion, preset => preset.approved),
      rate: mapQuery(oracles.rates.get(oracle)!, value => fromWei(value, DEFAULT_DECIMALS)),
      marketRate: suggestion?.quoteAddress
        ? combineQueries([price, prices[suggestion.quoteAddress]], getRelativePrice)
        : mapQuery(price, decimal),
      oracleUnit: suggestion?.unit,
      // Some oracles omit decimals(). Keep the error for the warning and use null to allow submission.
      oracleDecimals: decimals?.error ? { ...decimals, data: decimals.data ?? null } : decimals,
    },
  }
}
