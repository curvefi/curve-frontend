import { uniq } from 'lodash'
import { getOracleRateQueryOptions } from '@/dex/queries/create-pool/oracle-rate.query'
import { useVaultRates } from '@/dex/queries/create-pool/vault-rate.query'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import { fetchTokenDecimalsOptions } from '@evm-ui/queries/token-decimals.query'
import { useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import { zip } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { DEFAULT_DECIMALS, notFalsy } from '@primitives/objects.utils'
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
import { decimal, fromWei } from '@ui/lib/decimal'
import { getAssetSuggestion } from './asset-suggestions'
import { getRelativePrice } from './create-pool.utils'
import type { CreatePoolContext } from './types'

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
  const coins = notFalsy(...selections.map(({ token, choice }) => token && !token.basePool && { ...token, choice }))
  const { probes, rates: vaultRates } = useVaultRates(chainId, coins, enabled)
  const base = usePoolParameters({ chainId, poolAddress: basePool_1?.address }, addLiquidity && enabled)

  const rows = selections.map(({ token, suggestion, choice }, index) => {
    if (!enabled || !token) return { token }
    if (token.basePool) {
      return {
        token: {
          ...token,
          stableswap: {
            type: constQ<PoolAssetType>('basePool'),
            rate: mapQuery(base, data => decimal(data.virtualPrice)),
            detected: false,
            isErc4626: undefined,
            oracleDecimals: undefined,
          },
        },
      }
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
    if (type.data === 'oracle') {
      const oracleAddress = inputs.params[createPoolOracleAddressField(index)]
      return {
        oracle: {
          oracleAddress,
          options: getOracleRateQueryOptions({
            chainId,
            oracleAddress,
            oracleMethod: inputs.params[createPoolOracleMethodField(index)],
          }),
          token,
          config,
          suggestion: choice ? undefined : suggestion?.oracle,
        },
      }
    }
    const rate = type.data === 'vault' ? vaultRates[token.address] : mapQuery(type, (): Decimal => '1')
    return { token: { ...token, stableswap: { ...config, rate, oracleDecimals: undefined } } }
  })
  const oracles = notFalsy(...rows.map(r => r.oracle))
  const rates = useQueries({ queries: oracles.map(oracle => oracle.options) })

  const addresses = uniq(
    notFalsy(...zip(oracles, rates).map(([{ oracleAddress }, rate]) => rate.data && oracleAddress)),
  )
  const decimals = useQueries({
    queries: addresses.map(tokenAddress => fetchTokenDecimalsOptions({ chainId, tokenAddress })),
    combine: results => combineQueriesToObject(results, addresses),
  })
  const quotes = notFalsy(...oracles.map(o => o.suggestion?.quote))
  const prices = useTokenUsdRates({ chainId, tokenAddresses: [...tokenAddresses, ...quotes] })

  const poolTokens = rows.map((row): CreatePoolToken | undefined => {
    const oracleRate = zip(oracles, rates).find(([oracle]) => oracle === row.oracle)
    if (!oracleRate) return row.token
    const [{ token, config, suggestion, oracleAddress }, query] = oracleRate
    const price = prices[token.address]
    const marketRate = suggestion
      ? combineQueries([price, prices[suggestion.quote]], getRelativePrice)
      : mapQuery(price, decimal)
    const rate = mapQuery(query, value => fromWei(value, DEFAULT_DECIMALS))
    const oracleDecimals = oracleAddress && decimals[oracleAddress]
    return {
      ...token,
      stableswap: {
        ...config,
        rate,
        marketRate,
        oracleUnit: suggestion?.unit,
        // We set the data to `null` if the query is in error, that is expected when the decimals() function fails.
        // The error is displayed as a warning, but `null` passes the form validation and allows submission.
        oracleDecimals: oracleDecimals?.error
          ? { ...oracleDecimals, data: oracleDecimals.data ?? null }
          : oracleDecimals,
      },
    }
  })

  return { prices, tokens: poolTokens }
}
