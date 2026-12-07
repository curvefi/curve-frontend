import { zeroAddress } from 'viem'
import { NG_ASSET_TYPE } from '@/dex/components/PageCreatePool/constants'
import { TwoCryptoImplementation } from '@curvefi/api/lib/constants/twoCryptoImplementations'
import type { CurveApi } from '@evm-ui/features/connect-wallet/lib/types'
import { STABLE_NG_IMPLEMENTATION_INDEX, TRICRYPTO_TOKEN_COUNT } from './create-pool.constants'
import type { CreatePoolQuery } from './types'

const NO_ORACLE_METHOD = '0x00000000'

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
    assetTypes: [newCoinAssetType] = [NG_ASSET_TYPE.STANDARD],
    oracleAddresses: [newCoinOracleAddress] = [zeroAddress],
    oracleMethods: [newCoinOracleMethod] = [NO_ORACLE_METHOD],
  }: CreatePoolQuery,
) =>
  [
    'meta',
    curve.stableNgFactory,
    [
      basePool!,
      poolName,
      symbol,
      newCoinAddress,
      amplification,
      fee!,
      feeMultiplier!,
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
    assetTypes = coins.map(() => NG_ASSET_TYPE.STANDARD),
    oracleAddresses = coins.map(() => zeroAddress),
    oracleMethods = coins.map(() => NO_ORACLE_METHOD),
  }: CreatePoolQuery,
) =>
  [
    'plain',
    curve.stableNgFactory,
    [
      poolName,
      symbol,
      coins,
      amplification,
      fee!,
      feeMultiplier!,
      assetTypes,
      STABLE_NG_IMPLEMENTATION_INDEX,
      Number(priceOracleAveragingWindow),
      oracleAddresses,
      oracleMethods,
    ],
  ] as const

// TwoCrypto requires one relative price: quote coin in base-coin units. TriCrypto uses the full price array.
const getTwoCryptoImplementation = (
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
    initialPrices: [quoteCoinPriceInBaseCoin] = [],
    implementationIndex,
  }: CreatePoolQuery,
  defaultImplementation: TwoCryptoImplementation,
) =>
  [
    'twoCrypto',
    curve.twocryptoFactory,
    [
      poolName,
      symbol,
      coins,
      amplification,
      gamma!,
      midFee!,
      outFee!,
      allowedExtraProfit!,
      feeGamma!,
      adjustmentStep!,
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
  }: CreatePoolQuery,
) =>
  [
    'triCrypto',
    curve.tricryptoFactory,
    [
      poolName,
      symbol,
      coins,
      amplification,
      gamma!,
      midFee!,
      outFee!,
      allowedExtraProfit!,
      feeGamma!,
      adjustmentStep!,
      Number(movingAverageHalfTime),
      initialPrices!,
    ],
  ] as const

/** Selects the SDK factory and deployment arguments after createPoolValidationSuite has run. */
export const getCreatePoolImplementation = (curve: CurveApi, params: CreatePoolQuery) =>
  ({
    stableswap: () =>
      params.basePool ? getMetapoolImplementation(curve, params) : getPlainPoolImplementation(curve, params),
    cryptoswap: () =>
      params.coins.length === TRICRYPTO_TOKEN_COUNT
        ? getTriCryptoImplementation(curve, params)
        : getTwoCryptoImplementation(curve, params, TwoCryptoImplementation.DEFAULT),
    fxswap: () => getTwoCryptoImplementation(curve, params, TwoCryptoImplementation.FX_REGULAR_50_PERCENT),
  })[params.poolType]()
