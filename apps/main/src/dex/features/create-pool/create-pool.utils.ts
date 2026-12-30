import { zeroAddress } from 'viem'
import { NG_ASSET_TYPE } from '@/dex/components/PageCreatePool/constants'
import { getSupportedTokenCounts, isTriCrypto } from '@/dex/queries/create-pool/create-pool.constants'
import type { NetworkConfig } from '@/dex/types/main.types'
import { completeArray } from '@primitives/array.utils'
import {
  DEFAULT_DECIMALS,
  fromEntries,
  maybe,
  notFalsyArray,
  range,
  recordEntries,
  recordValues,
} from '@primitives/objects.utils'
import { POOL_TYPES } from '@ui/features/create-pool/constants'
import {
  createPoolAssetRateField,
  createPoolAssetTypeField,
  createPoolInitialPriceField,
  createPoolOracleAcknowledgedField,
  createPoolOracleAddressField,
  createPoolOracleApprovedField,
  createPoolOracleDecimalsField,
  createPoolOracleMethodField,
  createPoolTokenDecimalsField,
  createPoolTokenField,
  getCreatePoolInitialPriceIndices,
  getCreatePoolInitialPrices,
  getCreatePoolTokenDefaults,
  getCreatePoolTokens,
} from '@ui/features/create-pool/create-pool.utils'
import { TRICRYPTO_PRESETS, TWOCRYPTO_PRESETS } from '@ui/features/create-pool/presets'
import type {
  CreatePoolComputed,
  CreatePoolFormValues,
  CreatePoolInputs,
  CreatePoolToken,
  PoolTypeOption,
} from '@ui/features/create-pool/types'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { allTokenFields, getPoolDefaultValues } from '@ui/features/pool-forms/pool-form.utils'
import { decimal, decimalDivToPrecision } from '@ui/lib/decimal'
import { getAssetUpdates } from './asset-suggestions'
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

export function getRelativePrice(usd: number | undefined, quoteUsd: number | undefined) {
  const price = decimal(usd)
  const quote = decimal(quoteUsd)
  if (Number(price) && Number(quote)) return decimalDivToPrecision(price!, quote!, DEFAULT_DECIMALS)
}

const NG_ASSET_TYPES = {
  standard: NG_ASSET_TYPE.STANDARD,
  oracle: NG_ASSET_TYPE.ORACLE,
  rebasing: NG_ASSET_TYPE.REBASING,
  vault: NG_ASSET_TYPE.ERC4626,
  basePool: NG_ASSET_TYPE.STANDARD,
}

export function getTokenUpdates(values: CreatePoolInputs, selection: (CreatePoolToken | undefined)[], chainId: number) {
  // Wrapped deposits always use [new coin, base LP], regardless of which selector opened the metapool tab.
  const tokens = selection[0]?.basePool ? selection.toReversed() : selection
  const count = Math.max(values.tokenCount, tokens.length)
  const switchesCryptoFactory =
    isTriCrypto(values.poolType, values.tokenCount) !== isTriCrypto(values.poolType, tokens.length)
  const preset = switchesCryptoFactory && values.preset !== 'custom' && getCryptoType(tokens.length).presets[0]

  return {
    tokenCount: tokens.length,
    ...getTokenDefaults(count, tokens),
    ...getAssetUpdates(values, tokens, chainId),
    ...(preset && { preset: preset.id, ...preset.values }),
  }
}

function getDeploymentAsset(values: CreatePoolFormValues, index: number) {
  const asset = values[createPoolAssetTypeField(index)]

  if (asset === 'oracle')
    return {
      type: NG_ASSET_TYPES.oracle,
      address: values[createPoolOracleAddressField(index)],
      method: values[createPoolOracleMethodField(index)],
    }

  return { type: maybe(asset, type => NG_ASSET_TYPES[type]), address: zeroAddress, method: '0x00000000' }
}

/** Estimates and deployments pass the base pool separately from the new coins. */
export function getDeploymentParams(values: CreatePoolFormValues): DeploymentParams {
  const { poolType, tokenCount, poolName, symbol, amplification, basePool_1 } = values
  const tokens = getCreatePoolTokens(values, tokenCount)
  const coins = completeArray(tokens.filter(token => !token?.basePool).map(token => token?.address))
  const common = { poolType, poolName, symbol, amplification, coins }
  switch (poolType) {
    case 'stableswap': {
      const assets = coins?.map((_, index) => getDeploymentAsset(values, index))
      return {
        ...common,
        basePool: basePool_1?.address,
        fee: values.fee,
        feeMultiplier: values.feeMultiplier,
        priceOracleAveragingWindow: values.priceOracleAveragingWindow,
        assetTypes: completeArray(assets?.map(asset => asset.type)),
        oracleAddresses: completeArray(assets?.map(asset => asset.address)),
        oracleMethods: completeArray(assets?.map(asset => asset.method)),
      }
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

/** Retrieves a list of create pool fields that are dependent on the selected assetType **/
const getAssetParameterFields = (values: CreatePoolFormValues, index: number) => {
  const type = createPoolAssetTypeField(index)
  return values[type] === 'basePool'
    ? []
    : notFalsyArray(
        [type, createPoolAssetRateField(index)],
        values[type] === 'oracle' && [
          createPoolOracleAddressField(index),
          createPoolOracleDecimalsField(index),
          createPoolOracleMethodField(index),
        ],
        values[type] === 'oracle' &&
          !values[createPoolOracleApprovedField(index)] && [createPoolOracleAcknowledgedField(index)],
      )
}

export function checkStepsCompleted(
  { values, params, formState }: ValidatedForm<CreatePoolInputs, CreatePoolContext, CreatePoolComputed>,
  { supported }: { supported: boolean },
) {
  const { poolType, tokenCount, addLiquidity } = values
  const data: CreatePoolFormValues = { ...params, ...values }
  const type = poolType && POOL_TYPES[poolType]

  const steps = recordEntries({
    tokens: range(tokenCount).map(createPoolTokenField),
    'pool-type': ['poolType'],
    parameters: notFalsyArray(
      type?.parameters.map(p => p.name),
      type?.supportsTokenOracles &&
        !('isSeed' in params) &&
        range(tokenCount).flatMap(index => getAssetParameterFields(data, index)),
      type?.requiresInitialPrices && getCreatePoolInitialPriceIndices(tokenCount).map(createPoolInitialPriceField),
    ),
    liquidity: addLiquidity ? allTokenFields(tokenCount) : [],
    name: ['poolName', 'symbol'],
  } satisfies Record<string, (keyof typeof data)[]>)

  const next = steps.findIndex(
    ([step, fields]) =>
      (step === 'pool-type' && !supported) ||
      fields.some(field => data[field] === undefined || formState.errors[field]),
  )
  return fromEntries(steps.map(([step], index) => [step, next < 0 || index < next]))
}
