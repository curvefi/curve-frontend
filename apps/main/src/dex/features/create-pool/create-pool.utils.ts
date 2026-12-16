import { zeroAddress } from 'viem'
import { NG_ASSET_TYPE } from '@/dex/components/PageCreatePool/constants'
import { getSupportedTokenCounts, isTriCrypto } from '@/dex/queries/create-pool/create-pool.constants'
import type { NetworkConfig } from '@/dex/types/main.types'
import { completeArray } from '@primitives/array.utils'
import { fromEntries, notFalsyArray, range, recordEntries, recordValues } from '@primitives/objects.utils'
import { POOL_TYPES } from '@ui/features/create-pool/constants'
import {
  createPoolInitialPriceField,
  createPoolTokenDecimalsField,
  createPoolTokenField,
  getCreatePoolInitialPriceIndices,
  getCreatePoolInitialPrices,
  getCreatePoolTokenDefaults,
  getCreatePoolTokens,
} from '@ui/features/create-pool/create-pool.utils'
import { TWOCRYPTO_PRESETS, TRICRYPTO_PRESETS } from '@ui/features/create-pool/presets'
import type {
  CreatePoolComputed,
  CreatePoolInputs,
  CreatePoolToken,
  PoolTypeOption,
} from '@ui/features/create-pool/types'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { allTokenFields, getPoolDefaultValues } from '@ui/features/pool-forms/pool-form.utils'
import type { CreatePoolContext, DeploymentParams } from './types'

function getCryptoType(count: number) {
  const presets = isTriCrypto('cryptoswap', count) ? TRICRYPTO_PRESETS : TWOCRYPTO_PRESETS
  return { ...POOL_TYPES.cryptoswap, defaultPreset: presets[0].id, presets }
}

export function getCreatePoolTypes(network: NetworkConfig, count: number, isMeta: boolean): PoolTypeOption[] {
  const supported = getSupportedTokenCounts(network)
  return recordValues({ ...POOL_TYPES, cryptoswap: getCryptoType(count) }).map(type => ({
    ...type,
    disabled: !supported[type.id].includes(count) || (isMeta && type.id !== 'stableswap'),
  }))
}

export const getTokenDefaults = (count: number, tokens: (CreatePoolToken | undefined)[] = []) => ({
  ...getCreatePoolTokenDefaults(count, tokens),
  ...fromEntries(range(count).map(i => [createPoolTokenDecimalsField(i), tokens[i]?.decimals])),
  ...getPoolDefaultValues(count),
})

export function getTokenUpdates(values: CreatePoolInputs, selection: (CreatePoolToken | undefined)[]) {
  // Wrapped deposits always use [new coin, base LP], regardless of which selector opened the metapool tab.
  const tokens = selection[0]?.basePool ? selection.toReversed() : selection
  const count = Math.max(values.tokenCount, tokens.length)
  const updates = { tokenCount: tokens.length, ...getTokenDefaults(count, tokens) }
  if (values.poolType !== 'cryptoswap' || values.preset === 'custom') return updates
  const { presets, defaultPreset } = getCryptoType(tokens.length)
  if (presets.some(p => p.id === values.preset)) return updates
  return { ...updates, preset: defaultPreset, ...presets.find(p => p.id === defaultPreset)?.values }
}

/** Estimates and deployments pass the base pool separately from the new coins. */
export function getDeploymentParams(values: CreatePoolInputs): DeploymentParams {
  const { poolType, tokenCount, poolName, symbol, amplification, basePool_1 } = values
  const tokens = getCreatePoolTokens(values, tokenCount)
  const coins = completeArray(tokens.filter(token => !token?.basePool).map(token => token?.address))
  const common = { poolType, poolName, symbol, amplification, coins }
  switch (poolType) {
    case 'stableswap':
      return {
        ...common,
        basePool: basePool_1?.address,
        fee: values.fee,
        feeMultiplier: values.feeMultiplier,
        priceOracleAveragingWindow: values.priceOracleAveragingWindow,
        assetTypes: coins?.map(() => NG_ASSET_TYPE.STANDARD),
        oracleAddresses: coins?.map(() => zeroAddress),
        oracleMethods: coins?.map(() => '0x00000000'),
      }
    case 'cryptoswap':
    case 'fxswap':
      return {
        ...common,
        gamma: values.gamma,
        midFee: values.midFee,
        outFee: values.outFee,
        allowedExtraProfit: values.allowedExtraProfit,
        feeGamma: values.feeGamma,
        adjustmentStep: values.adjustmentStep,
        movingAverageHalfTime: values.movingAverageHalfTime,
        initialPrices: completeArray(getCreatePoolInitialPrices(values, tokenCount)),
      }
    default:
      return common
  }
}

export function checkStepsCompleted(
  { values, params, formState }: ValidatedForm<CreatePoolInputs, CreatePoolContext, CreatePoolComputed>,
  supported: boolean,
) {
  const { poolType, tokenCount, addLiquidity } = values
  const data: CreatePoolInputs & CreatePoolComputed = { ...params, ...values }
  const type = poolType && POOL_TYPES[poolType]
  const steps = recordEntries({
    tokens: range(tokenCount).map(createPoolTokenField),
    'pool-type': ['poolType'],
    parameters: notFalsyArray(
      type?.parameters.map(p => p.name),
      type?.requiresInitialPrices && getCreatePoolInitialPriceIndices(tokenCount).map(createPoolInitialPriceField),
    ),
    liquidity: addLiquidity ? allTokenFields(tokenCount) : [],
    name: ['poolName', 'symbol'],
  } satisfies Record<string, (keyof typeof data)[]>)
  const next = steps.findIndex(
    ([step, fields]) =>
      (step === 'pool-type' && !supported) || fields.some(field => data[field] == null || formState.errors[field]),
  )
  return fromEntries(steps.map(([step], index) => [step, next < 0 || index < next]))
}
