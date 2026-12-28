import { skipWhen, test } from 'vest'
import { ethAddress } from 'viem'
import { NG_ASSET_TYPE } from '@/dex/components/PageCreatePool/constants'
import { INVALID_POOLS_NAME_CHARACTERS } from '@/dex/constants'
import { getNetworks } from '@/dex/entities/networks'
import { TwoCryptoImplementation } from '@curvefi/api/lib/constants/twoCryptoImplementations'
import { getLib } from '@evm-ui/features/connect-wallet'
import { curveApiWithWalletValidationSuite } from '@evm-ui/queries/validation/curve-api-validation'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { DEFAULT_DECIMALS } from '@primitives/units.util'
import { decimalGreaterThan, toWei } from '@ui/lib/decimal'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { toFxSwapContractAmplification } from './create-pool-query.helpers'
import {
  CRYPTO_LIMITS,
  FXSWAP_LIMITS,
  isDefaultTwoCrypto,
  METAPOOL_NEW_TOKEN_COUNT,
  POOL_TOKEN_COUNTS,
  STABLE_NG_LIMITS,
  TRICRYPTO_LIMITS,
  TRICRYPTO_TOKEN_COUNT,
  TWOCRYPTO_V3_LIMITS,
} from './create-pool.constants'
import { getTwoCryptoV31Blueprint } from './two-crypto-blueprint.query'
import type { CreatePoolAvailabilityParams, CreatePoolParams } from './types'

const encoder = new TextEncoder()
export const ORACLE_METHOD_PATTERN = /^[a-zA-Z_][a-zA-Z0-9_]*\(\)$/

export const createPoolAvailabilityValidationSuite = createValidationSuite(
  ({ chainId, poolType }: CreatePoolAvailabilityParams) => {
    chainValidationGroup({ chainId })
    skipWhen(poolType == null, () => {
      test('poolType', 'Select a pool type', () => {
        enforce(poolType).inside(['stableswap', 'cryptoswap', 'fxswap'])
      })
    })
  },
)

export const createPoolValidationSuite = createValidationSuite((params: CreatePoolParams) => {
  const { userAddress, coins, poolName, symbol, amplification, poolType } = params
  const isTriCrypto = poolType === 'cryptoswap' && coins?.length === TRICRYPTO_TOKEN_COUNT
  const isMeta = poolType === 'stableswap' && !!params.basePool
  const isFxSwap = poolType === 'fxswap'
  const needsBlueprint = poolType === 'cryptoswap' && isDefaultTwoCrypto(coins?.length, params.implementationIndex)
  const isTwoCrypto = needsBlueprint && getTwoCryptoV31Blueprint({ chainId: params.chainId })
  const twoCryptoLimits = isTwoCrypto ? TWOCRYPTO_V3_LIMITS : CRYPTO_LIMITS
  const cryptoLimits = isTriCrypto ? TRICRYPTO_LIMITS : isFxSwap ? FXSWAP_LIMITS : twoCryptoLimits
  const limits = poolType === 'stableswap' ? STABLE_NG_LIMITS : cryptoLimits
  curveApiWithWalletValidationSuite.run(params)
  createPoolAvailabilityValidationSuite.run(params)
  test('poolType', 'Select a pool type', () => {
    enforce(poolType).isNotEmpty()
  })
  test('poolType', 'Pool creation is unavailable for this pool type on this network', () => {
    const network = getNetworks()[params.chainId!]
    const isAvailable =
      poolType === 'stableswap'
        ? network?.stableswapFactory
        : poolType === 'fxswap'
          ? network?.fxswapFactory && network.twocryptoFactory
          : isTriCrypto
            ? network?.tricryptoFactory
            : network?.twocryptoFactory
    enforce(!!isAvailable).equals(true)
  })
  userAddressValidationGroup(params)
  test('userAddress', 'Connect the wallet used for this estimate', () => {
    enforce(getLib('curveApi')?.signerAddress?.toLowerCase()).equals(userAddress?.toLowerCase())
  })
  test('coins', 'Select the required number of different ERC20 tokens', () => {
    enforce(coins?.length).inside(isMeta ? [METAPOOL_NEW_TOKEN_COUNT] : POOL_TOKEN_COUNTS[poolType ?? 'cryptoswap'])
    enforce(new Set(coins?.map(coin => coin.toLowerCase())).size).equals(coins?.length)
    coins?.forEach(coin => {
      enforce(coin).isAddress().isNotZeroAddress()
      enforce(coin.toLowerCase()).notEquals(ethAddress.toLowerCase())
    })
  })
  test('poolName', `Enter a pool name of at most ${limits.nameMaxBytes} bytes`, () => {
    enforce(poolName?.trim()).isNotEmpty()
    enforce(encoder.encode(poolName ?? '').length).lte(limits.nameMaxBytes)
  })
  test('poolName', `Pool name cannot contain ${INVALID_POOLS_NAME_CHARACTERS.join(', ')}`, () => {
    enforce(INVALID_POOLS_NAME_CHARACTERS.some(character => poolName?.includes(character))).equals(false)
  })
  test('symbol', `Enter an LP symbol of at most ${limits.symbolMaxBytes} bytes`, () => {
    enforce(symbol?.trim()).isNotEmpty()
    enforce(encoder.encode(symbol ?? '').length).lte(limits.symbolMaxBytes)
  })
  test('amplification', 'Enter an amplification within the factory limits', () => {
    enforce(isFxSwap && amplification ? toFxSwapContractAmplification(amplification) : amplification).matches(/^\d+$/)
    enforce(Number(amplification)).gte(limits.amplification.min).lte(limits.amplification.max)
  })

  if (params.poolType === 'stableswap') {
    const { basePool, fee, feeMultiplier, priceOracleAveragingWindow, assetTypes, oracleAddresses, oracleMethods } =
      params
    if (basePool != null) {
      test('basePool', 'Select a base pool address', () => {
        enforce(basePool).isAddress().isNotZeroAddress()
        enforce(basePool.toLowerCase()).notEquals(ethAddress.toLowerCase())
        enforce(coins?.some(coin => coin.toLowerCase() === basePool.toLowerCase())).equals(false)
      })
    }
    test('fee', 'Enter a swap fee between 0% and 1%', () => {
      enforce(fee).isDecimal().gte(STABLE_NG_LIMITS.fee.min).lte(STABLE_NG_LIMITS.fee.max)
    })
    test('feeMultiplier', 'Enter a multiplier of at least 1 with a maximum dynamic fee of 50%', () => {
      enforce(feeMultiplier).isDecimal().gte(STABLE_NG_LIMITS.feeMultiplier.min)
      enforce(Number(fee) * Number(feeMultiplier)).lte(STABLE_NG_LIMITS.maxDynamicFee)
    })
    test('priceOracleAveragingWindow', 'Enter a positive whole number of seconds', () => {
      enforce(priceOracleAveragingWindow).matches(/^\d+$/)
      enforce(Number(priceOracleAveragingWindow))
        .gte(STABLE_NG_LIMITS.priceOracleAveragingWindow.min)
        .lte(STABLE_NG_LIMITS.priceOracleAveragingWindow.max)
    })
    test('assetTypes', 'Specify a valid asset type for each coin', () => {
      enforce(assetTypes).isArray()
      enforce(assetTypes?.length).equals(coins?.length)
      assetTypes?.forEach(type => enforce(type).inside(Object.values(NG_ASSET_TYPE)))
    })
    test('oracleAddresses', 'Specify an oracle address for each oracle coin', () => {
      enforce(oracleAddresses).isArray()
      enforce(oracleAddresses?.length).equals(coins?.length)
      assetTypes?.forEach((type, index) => {
        if (type === NG_ASSET_TYPE.ORACLE) enforce(oracleAddresses?.[index]).isAddress().isNotZeroAddress()
      })
    })
    test('oracleMethods', 'Specify a no-argument function signature for each oracle coin', () => {
      enforce(oracleMethods).isArray()
      enforce(oracleMethods?.length).equals(coins?.length)
      assetTypes?.forEach((type, index) => {
        if (type === NG_ASSET_TYPE.ORACLE) enforce(oracleMethods?.[index]).matches(ORACLE_METHOD_PATTERN)
      })
    })
    return
  }

  if (params.poolType !== 'cryptoswap' && params.poolType !== 'fxswap') return
  const {
    gamma,
    midFee,
    outFee,
    allowedExtraProfit,
    feeGamma,
    adjustmentStep,
    movingAverageHalfTime,
    initialPrices,
    implementationIndex,
  } = params
  const { initialPrice, minMovingAverageHalfTime, maxMovingAverageTime } = cryptoLimits
  test('gamma', 'Enter gamma within the factory limits', () => {
    enforce(gamma).isDecimal().gte(cryptoLimits.gamma.min).lte(cryptoLimits.gamma.max)
  })
  skipWhen(!isTwoCrypto, () => {
    test('gamma', 'This gamma is reserved for pools that require initialization', () => {
      enforce(toWei(gamma!, DEFAULT_DECIMALS)).notEquals(TWOCRYPTO_V3_LIMITS.reservedGamma)
    })
  })
  test('midFee', 'Enter a mid fee within the factory limits', () => {
    enforce(midFee).isDecimal().gte(cryptoLimits.midFee.min).lte(cryptoLimits.midFee.max)
  })
  test('outFee', `Out fee must be at least the mid fee and at most ${cryptoLimits.outFee.max}%`, () => {
    enforce(outFee).isDecimal().gte(midFee!).lte(cryptoLimits.outFee.max)
  })
  test('allowedExtraProfit', 'Enter a value within the factory limits', () => {
    enforce(allowedExtraProfit).isDecimal().gte(cryptoLimits.allowedExtraProfit.min)
    if (isTwoCrypto)
      enforce(decimalGreaterThan(allowedExtraProfit!, `${TWOCRYPTO_V3_LIMITS.allowedExtraProfit.max}`)).isFalsy()
    else enforce(allowedExtraProfit).lte(cryptoLimits.allowedExtraProfit.max)
  })
  test('feeGamma', 'Enter fee gamma within the factory limits', () => {
    const { min, max } = cryptoLimits.feeGamma
    enforce(feeGamma).isDecimal()
    if (isTwoCrypto) {
      enforce(feeGamma).gt(min)
      enforce(decimalGreaterThan(feeGamma!, `${max}`)).isFalsy()
    } else enforce(feeGamma).gte(min).lte(max)
  })
  test('adjustmentStep', 'Enter an adjustment step within the factory limits', () => {
    const { min, max } = cryptoLimits.adjustmentStep
    enforce(adjustmentStep).isDecimal()
    if (isTwoCrypto) {
      enforce(adjustmentStep).gt(min)
      enforce(decimalGreaterThan(adjustmentStep!, `${max}`)).isFalsy()
    } else enforce(adjustmentStep).gte(min).lte(max)
  })
  if (isTwoCrypto) {
    test('adjustmentStep', 'Maximum adjustment step must be at least the minimum step', () => {
      enforce(decimalGreaterThan(allowedExtraProfit!, adjustmentStep!)).isFalsy()
    })
  }
  test('movingAverageHalfTime', 'Enter a whole half-life within the factory limits', () => {
    enforce(movingAverageHalfTime).matches(/^\d+$/)
    const seconds = Number(movingAverageHalfTime)
    enforce(seconds).gte(minMovingAverageHalfTime)
    // FXSwap and older TwoCrypto implementations limit the converted time constant.
    enforce(isTriCrypto || isTwoCrypto ? seconds : Math.round(seconds / Math.LN2)).lte(maxMovingAverageTime)
  })
  test('initialPrices', 'Enter an initial price for every coin after the first', () => {
    enforce(initialPrices?.length).equals((coins?.length ?? 0) - 1)
    initialPrices?.forEach(price => {
      enforce(price).isDecimal()
      if (isTwoCrypto) {
        enforce(decimalGreaterThan(price, initialPrice.min)).isTruthy()
        enforce(decimalGreaterThan(initialPrice.max, price)).isTruthy()
      } else enforce(price).gte(initialPrice.min).lte(initialPrice.max)
    })
  })
  skipWhen(!needsBlueprint, () => {
    test('implementationIndex', 'TwoCrypto pool version is unavailable', () => {
      enforce(isTwoCrypto).isBoolean()
    })
  })
  test('implementationIndex', 'Select an implementation supported by this pool type', () => {
    if (isTriCrypto) enforce(implementationIndex == null).equals(true)
    else if (implementationIndex != null) {
      enforce(implementationIndex).inside(
        params.poolType === 'fxswap'
          ? [TwoCryptoImplementation.FX_25_PERCENT, TwoCryptoImplementation.FX_REGULAR_50_PERCENT]
          : [
              TwoCryptoImplementation.DEFAULT,
              TwoCryptoImplementation.YB_POOLS_0_PERCENT,
              TwoCryptoImplementation.SETTABLE_ADMIN_FEE,
            ],
      )
    }
  })
})
