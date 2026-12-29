import { TwoCryptoImplementation } from '@curvefi/api/lib/constants/twoCryptoImplementations'
import type { CurveApi } from '@evm-ui/features/connect-wallet/lib/types'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import type { PoolType } from '@ui/features/create-pool/types'
import { decimalMultiply } from '@ui/lib/decimal'
import { FXSWAP_A_SCALE, STABLE_NG_IMPLEMENTATION_INDEX, isTriCrypto } from './create-pool.constants'
import type { CreatePoolQuery, CryptoSwapCreatePoolQuery, StableSwapCreatePoolQuery } from './types'

// A metapool adds exactly one new coin; the factory resolves the base pool's LP token separately.
const getMetapoolImplementation = (
  curve: CurveApi,
  {
    basePool,
    poolName,
    symbol,
    coins: [newCoinAddress],
    amplification,
    fee,
    feeMultiplier,
    priceOracleAveragingWindow,
    assetTypes: [newCoinAssetType],
    oracleAddresses: [newCoinOracleAddress],
    oracleMethods: [newCoinOracleMethod],
  }: StableSwapCreatePoolQuery & { basePool: Address },
) =>
  [
    'meta',
    curve.stableNgFactory,
    [
      basePool,
      poolName,
      symbol,
      newCoinAddress,
      amplification,
      fee,
      feeMultiplier,
      Number(priceOracleAveragingWindow),
      STABLE_NG_IMPLEMENTATION_INDEX,
      newCoinAssetType,
      newCoinOracleMethod,
      newCoinOracleAddress,
    ],
  ] as const

const getPlainPoolImplementation = (
  curve: CurveApi,
  {
    poolName,
    symbol,
    coins,
    amplification,
    fee,
    feeMultiplier,
    priceOracleAveragingWindow,
    assetTypes,
    oracleAddresses,
    oracleMethods,
  }: StableSwapCreatePoolQuery,
) =>
  [
    'plain',
    curve.stableNgFactory,
    [
      poolName,
      symbol,
      coins,
      amplification,
      fee,
      feeMultiplier,
      assetTypes,
      STABLE_NG_IMPLEMENTATION_INDEX,
      Number(priceOracleAveragingWindow),
      oracleAddresses,
      oracleMethods,
    ],
  ] as const

export const getContractAmplification = (poolType: PoolType, value: Decimal) =>
  poolType === 'fxswap' ? decimalMultiply(value, FXSWAP_A_SCALE) : value

// TwoCrypto requires one relative price: quote coin in base-coin units. TriCrypto uses the full price array.
const getTwoCryptoImplementation = (
  curve: CurveApi,
  {
    poolType,
    poolName,
    symbol,
    coins,
    amplification,
    gamma,
    midFee,
    outFee,
    allowedExtraProfit,
    feeGamma,
    adjustmentStep,
    movingAverageHalfTime,
    initialPrices: [quoteCoinPriceInBaseCoin],
    implementationIndex,
  }: CryptoSwapCreatePoolQuery,
  defaultImplementation: TwoCryptoImplementation,
) =>
  [
    'twoCrypto',
    curve.twocryptoFactory,
    [
      poolName,
      symbol,
      coins,
      getContractAmplification(poolType, amplification),
      gamma,
      midFee,
      outFee,
      allowedExtraProfit,
      feeGamma,
      adjustmentStep,
      Math.round(Number(movingAverageHalfTime) / Math.LN2),
      quoteCoinPriceInBaseCoin,
      implementationIndex ?? defaultImplementation,
    ],
  ] as const

const getTriCryptoImplementation = (
  curve: CurveApi,
  {
    poolName,
    symbol,
    coins,
    amplification,
    gamma,
    midFee,
    outFee,
    allowedExtraProfit,
    feeGamma,
    adjustmentStep,
    movingAverageHalfTime,
    initialPrices,
  }: CryptoSwapCreatePoolQuery,
) =>
  [
    'triCrypto',
    curve.tricryptoFactory,
    [
      poolName,
      symbol,
      coins,
      amplification,
      gamma,
      midFee,
      outFee,
      allowedExtraProfit,
      feeGamma,
      adjustmentStep,
      Number(movingAverageHalfTime),
      initialPrices,
    ],
  ] as const

/** Selects the SDK factory and deployment arguments after createPoolValidationSuite has run. */
export const getCreatePoolImplementation = (curve: CurveApi, params: CreatePoolQuery) => {
  switch (params.poolType) {
    case 'stableswap':
      return params.basePool
        ? getMetapoolImplementation(curve, { ...params, basePool: params.basePool })
        : getPlainPoolImplementation(curve, params)
    case 'cryptoswap':
      return isTriCrypto(params.poolType, params.coins.length)
        ? getTriCryptoImplementation(curve, params)
        : getTwoCryptoImplementation(curve, params, TwoCryptoImplementation.DEFAULT)
    case 'fxswap':
      return getTwoCryptoImplementation(curve, params, TwoCryptoImplementation.FX_REGULAR_50_PERCENT)
  }
}
