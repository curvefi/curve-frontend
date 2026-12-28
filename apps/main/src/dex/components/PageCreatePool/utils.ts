import { BigNumber } from 'bignumber.js'
import { isAddress } from 'viem'
import {
  STABLESWAP,
  CRYPTOSWAP,
  FXSWAP,
  NG_ASSET_TYPE,
  isTwoCryptoPool,
  TWOCRYPTO_MIN_MAX_PARAMETERS,
} from '@/dex/components/PageCreatePool/constants'
import type { SwapType, TokenState } from '@/dex/components/PageCreatePool/types'
import { TWOCRYPTO_V3_LIMITS } from '@/dex/queries/create-pool/create-pool.constants'
import { ORACLE_METHOD_PATTERN } from '@/dex/queries/create-pool/create-pool.validation'
import type { CreatePoolSlice } from '@/dex/store/createCreatePoolSlice'
import { DEFAULT_DECIMALS } from '@primitives/units.util'
import type { Query } from '@ui/features/queries/util'
import { toWei } from '@ui/lib/decimal'

export const checkSwapType = (swapType: SwapType) => swapType !== ''

export const checkTokensInPoolUnset = (
  tokenA: TokenState,
  tokenB: TokenState,
  tokenC: TokenState,
  tokenD: TokenState,
  tokenE: TokenState,
  tokenF: TokenState,
  tokenG: TokenState,
  tokenH: TokenState,
) =>
  tokenA.address !== '' ||
  tokenB.address !== '' ||
  tokenC.address !== '' ||
  tokenD.address !== '' ||
  tokenE.address !== '' ||
  tokenF.address !== '' ||
  tokenG.address !== '' ||
  tokenH.address !== ''

export const checkTokensInPool = (
  swapType: SwapType,
  tokenA: TokenState,
  tokenB: TokenState,
  tokenC: TokenState,
  tokenD: TokenState,
  tokenE: TokenState,
  tokenF: TokenState,
  tokenG: TokenState,
  tokenH: TokenState,
  tricryptoEnabled: boolean,
  cryptoSwapEnabled: boolean,
) => {
  // make sure three tokens is selected when tricrypto but no twocrypto
  if (swapType === CRYPTOSWAP && tricryptoEnabled && !cryptoSwapEnabled) {
    return tokenA.address !== '' && tokenB.address !== '' && tokenC.address !== ''
  }

  if (containsOracle([tokenA, tokenB, tokenC, tokenD, tokenE, tokenF, tokenG, tokenH]) && swapType === STABLESWAP) {
    return (
      oraclesReady([tokenA, tokenB, tokenC, tokenD, tokenE, tokenF, tokenG, tokenH]) &&
      tokenA.address !== '' &&
      tokenB.address !== ''
    )
  }

  return tokenA.address !== '' && tokenB.address !== ''
}

export const checkParameters = (
  swapType: SwapType,
  {
    stableSwapFee,
    midFee,
    gamma,
    feeGamma,
    allowedExtraProfit,
    adjustmentStep,
  }: CreatePoolSlice['createPool']['parameters'],
  initialPrice: string[],
  tokenAmount: number,
  tokenA: TokenState,
  tokenB: TokenState,
  tokenC: TokenState,
  tricryptoEnabled: boolean,
  poolPresetIndex: number | null,
  blueprint: Query<boolean>,
) => {
  if (poolPresetIndex === null) return false
  if (swapType === STABLESWAP) return stableSwapFee !== null
  const isTwoCrypto = isTwoCryptoPool(swapType, tokenAmount)
  if (isTwoCrypto && blueprint.data == null) return false
  if (isTwoCrypto && blueprint.data) {
    if (toWei(gamma, DEFAULT_DECIMALS) === TWOCRYPTO_V3_LIMITS.reservedGamma) return false
    if (!BigNumber(feeGamma).gte(TWOCRYPTO_MIN_MAX_PARAMETERS.feeGamma.min)) return false
    if (!BigNumber(adjustmentStep).gte(TWOCRYPTO_MIN_MAX_PARAMETERS.adjustmentStep.min)) return false
    if (BigNumber(allowedExtraProfit).gt(adjustmentStep)) return false
    const price = BigNumber(initialPrice[0]).decimalPlaces(DEFAULT_DECIMALS, BigNumber.ROUND_DOWN)
    if (!price.gt(TWOCRYPTO_V3_LIMITS.initialPrice.min) || !price.lt(TWOCRYPTO_V3_LIMITS.initialPrice.max)) return false
  }
  if (swapType === CRYPTOSWAP || swapType === FXSWAP) {
    if (isTricrypto(tricryptoEnabled, tokenAmount, tokenA, tokenB, tokenC))
      return midFee !== null && initialPrice[0] !== '0' && initialPrice[1] !== '0'
    return midFee !== null && initialPrice[0] !== '0'
  }
  return false
}

export const checkPoolInfo = (stableswapNg: boolean, swapType: SwapType, poolSymbol: string, poolName: string) =>
  poolSymbol !== '' && poolName !== '' && (swapType == STABLESWAP || stableswapNg)

export const validateOracleFunction = (functionName: string) => ORACLE_METHOD_PATTERN.test(functionName)

export const oraclesReady = (tokens: TokenState[]) => {
  const oracleTokens = tokens.filter(token => token.ngAssetType === NG_ASSET_TYPE.ORACLE)
  const addressesValid = oracleTokens.every(token => isAddress(token.oracle.address))
  const functionsValid = oracleTokens.every(token => validateOracleFunction(token.oracle.functionName))
  const ratesValid = oracleTokens.every(token => token.oracle.rate !== undefined)
  return addressesValid && functionsValid && ratesValid
}

export const containsOracle = (tokens: TokenState[]) =>
  tokens.some(token => token.ngAssetType === NG_ASSET_TYPE.ORACLE && token.address !== '')

export const checkFormReady = (
  poolTypeValid: boolean,
  tokensInPoolValid: boolean,
  parametersValid: boolean,
  poolInfoValid: boolean,
) => poolTypeValid && tokensInPoolValid && parametersValid && poolInfoValid

export const isTricrypto = (
  tricryptoEnabled: boolean,
  tokenAmount: number,
  tokenA: TokenState,
  tokenB: TokenState,
  tokenC: TokenState,
) => tricryptoEnabled && tokenAmount === 3 && tokenA.address !== '' && tokenB.address !== '' && tokenC.address !== ''
