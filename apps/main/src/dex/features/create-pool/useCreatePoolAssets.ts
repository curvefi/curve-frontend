import { defaults, uniqBy } from 'lodash'
import { getOracleRateQueryOptions, type OracleQueryOptions } from '@/dex/queries/create-pool/oracle-rate.query'
import { useVaultRates } from '@/dex/queries/create-pool/vault-rate.query'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import { useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import type { Decimal } from '@primitives/decimal.utils'
import { DEFAULT_DECIMALS, fromEntries, notFalsy, notFalsyArray } from '@primitives/objects.utils'
import {
  createPoolAssetChoiceField,
  createPoolOracleAddressField,
  createPoolOracleMethodField,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolInputs, CreatePoolToken, PoolAssetType } from '@ui/features/create-pool/types'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { combineQueries, combineQueriesToObject } from '@ui/features/queries/combine'
import { useQueries } from '@ui/features/queries/query-hooks'
import { constQ, mapQuery } from '@ui/features/queries/util'
import { useShallowData } from '@ui/hooks/useShallowData'
import { decimal, fromWei } from '@ui/lib/decimal'
import { getAssetSuggestion } from './asset-suggestions'
import { getOracleAddress, getRelativePrice } from './create-pool.utils'
import type { CreatePoolContext } from './types'

function getOracleQuery({ params, values }: FormValues<CreatePoolInputs, CreatePoolContext>, index: number) {
  const address = createPoolOracleAddressField(index)
  const method = createPoolOracleMethodField(index)

  // Only query the contract once both fields have settled.
  const ready = params[address] === values[address] && params[method] === values[method]

  return getOracleRateQueryOptions({
    chainId: params.chainId,
    oracleAddress: ready ? getOracleAddress(params[address]) : undefined,
    oracleMethod: params[method],
  })
}

const oracleKey = ({ queryKey: [{ oracleAddress, oracleMethod }] }: OracleQueryOptions) =>
  `${oracleAddress}:${oracleMethod}`

// All rows use the form's chain. Tokens using the same contract and method share a rate.
function useOracleRates(options: OracleQueryOptions[]) {
  const queries = uniqBy(options, oracleKey)
  return useQueries({ queries, combine: results => combineQueriesToObject(results, queries.map(oracleKey)) })
}

/** Returns USD prices for all pool types and resolves each Stableswap token slot's asset type and conversion rate. */
export function useCreatePoolAssets(
  inputs: FormValues<CreatePoolInputs, CreatePoolContext>,
  tokens: (CreatePoolToken | undefined)[],
  tokenAddresses: string[],
  supportsTokenOracles: boolean | undefined,
) {
  const { chainId, addLiquidity, basePool_1 } = inputs.params
  const enabled = supportsTokenOracles === true
  const selections = tokens.map((token, index) => ({
    token,
    suggestion: getAssetSuggestion(chainId, tokens, index),
    choice: inputs.values[createPoolAssetChoiceField(index)],
  }))
  const oracleDefaults = fromEntries(
    notFalsyArray(
      ...selections.map(
        ({ suggestion }, i) =>
          suggestion?.oracle &&
          ([
            [createPoolOracleAddressField(i), suggestion.oracle.address],
            [createPoolOracleMethodField(i), suggestion.oracle.method],
          ] as const),
      ),
    ),
  )
  const oracleInputs = {
    ...inputs,
    values: defaults({ ...inputs.values }, oracleDefaults),
    params: defaults({ ...inputs.params }, oracleDefaults),
  }
  const coins = notFalsy(...selections.map(({ token, choice }) => token && !token.basePool && { ...token, choice }))
  const { probes, rates: vaultRates } = useVaultRates(chainId, coins, enabled)
  const base = usePoolParameters({ chainId, poolAddress: basePool_1?.address }, addLiquidity && enabled)

  const rows = selections.map(({ token, suggestion, choice }, index) => {
    if (!enabled || !token) return { token }
    if (token.basePool) {
      const rate = mapQuery(base, data => decimal(data.virtualPrice))
      const stableswap = { type: constQ<PoolAssetType>('basePool'), rate, detected: false, isErc4626: undefined }
      return { token: { ...token, stableswap } }
    }

    const probe = probes[token.address]
    const type = choice
      ? constQ<PoolAssetType>(choice)
      : mapQuery(probe, ({ isErc4626 }): PoolAssetType => (isErc4626 ? 'vault' : (suggestion?.type ?? 'standard')))
    const config = {
      type,
      detected: !choice && !!type.data && type.data !== 'standard',
      isErc4626: mapQuery(probe, data => data.isErc4626),
    }
    const oracle = type.data === 'oracle' && {
      query: getOracleQuery(oracleInputs, index),
      suggestion: choice ? undefined : suggestion?.oracle,
    }
    return { token, config, oracle }
  })
  const oracles = notFalsy(...rows.map(r => r.oracle))
  const rates = useOracleRates(oracles.map(o => o.query))
  const quotes = notFalsy(...oracles.map(o => o.suggestion?.quote))
  const prices = useTokenUsdRates({ chainId, tokenAddresses: useShallowData([...tokenAddresses, ...quotes]) })

  return {
    prices,
    oracleInputs,
    tokens: rows.map(({ token, config, oracle }): CreatePoolToken | undefined => {
      if (!token || !config) return token
      if (oracle) {
        const { query, suggestion } = oracle
        const rate = mapQuery(rates[oracleKey(query)], value => fromWei(value, DEFAULT_DECIMALS))
        const price = prices[token.address]
        const marketRate = suggestion
          ? combineQueries([price, prices[suggestion.quote]], getRelativePrice)
          : mapQuery(price, decimal)
        return { ...token, stableswap: { ...config, rate, marketRate, oracleUnit: suggestion?.unit } }
      }

      const rate = config.type.data === 'vault' ? vaultRates[token.address] : mapQuery(config.type, (): Decimal => '1')
      return { ...token, stableswap: { ...config, rate } }
    }),
  }
}
