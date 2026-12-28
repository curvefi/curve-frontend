import { each, omitWhen, skipWhen, test } from 'vest'
import { ethAddress } from 'viem'
import { NG_ASSET_TYPE } from '@/dex/components/PageCreatePool/constants'
import { INVALID_POOLS_NAME_CHARACTERS } from '@/dex/constants'
import { getNetworks } from '@/dex/entities/networks'
import { TwoCryptoImplementation } from '@curvefi/api/lib/constants/twoCryptoImplementations'
import { getLib } from '@evm-ui/features/connect-wallet'
import { curveApiWithWalletValidationSuite } from '@evm-ui/queries/validation/curve-api-validation'
import {
  evmAddressValidationGroup,
  userAddressValidationGroup,
} from '@evm-ui/queries/validation/evm-address-validation'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes, type Nullish } from '@primitives/objects.utils'
import { DEFAULT_DECIMALS } from '@primitives/units.util'
import { decimalGreaterThan, toWei } from '@ui/lib/decimal'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { getContractAmplification } from './create-pool-query.helpers'
import {
  getCryptoLimits,
  getPoolLimits,
  getSupportedTokenCounts,
  isDefaultTwoCrypto,
  isTriCrypto,
  METAPOOL_NEW_TOKEN_COUNT,
  METAPOOL_TOKEN_COUNT,
  POOL_TOKEN_COUNTS,
  STABLE_NG_LIMITS,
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

export const validateInitialPrice = (price: Decimal | Nullish, limits: ReturnType<typeof getCryptoLimits>) => {
  const { min, max } = limits.initialPrice
  enforce(price).isDecimal()
  if (limits === TWOCRYPTO_V3_LIMITS) {
    enforce(decimalGreaterThan(price!, min)).isTruthy()
    enforce(decimalGreaterThan(max, price!)).isTruthy()
  } else enforce(price).gte(min).lte(max)
}

export const createPoolValidationSuite = createValidationSuite((params: CreatePoolParams) => {
  const { userAddress, coins, poolType } = params
  const triCrypto = isTriCrypto(poolType, coins?.length)
  const isMeta = poolType === 'stableswap' && !!params.basePool
  const needsBlueprint = poolType === 'cryptoswap' && isDefaultTwoCrypto(coins?.length, params.implementationIndex)
  const isTwoCryptoV31 = needsBlueprint && getTwoCryptoV31Blueprint({ chainId: params.chainId })
  const cryptoLimits = getCryptoLimits(poolType, coins?.length, isTwoCryptoV31)
  curveApiWithWalletValidationSuite.run(params)
  createPoolAvailabilityValidationSuite.run(params)
  test('poolType', 'Select a pool type', () => {
    enforce(poolType).isNotEmpty()
  })
  test('poolType', 'Pool creation is unavailable for this pool type on this network', () => {
    const counts = getSupportedTokenCounts(getNetworks()[params.chainId!])
    enforce(isMeta ? METAPOOL_TOKEN_COUNT : coins?.length).inside(poolType ? counts[poolType] : [])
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
  validatePoolParameters(params, coins?.length, cryptoLimits)
  skipWhen(poolType !== 'stableswap', () => {
    const { basePool, assetTypes, oracleAddresses, oracleMethods } = params
    skipWhen(basePool == null, () => {
      test('basePool', 'Select a base pool address', () => {
        enforce(basePool).isAddress().isNotZeroAddress()
        enforce(basePool?.toLowerCase())
          .notEquals(ethAddress.toLowerCase())
          .notInside(coins?.map(coin => coin.toLowerCase()) ?? [])
      })
    })
    test('assetTypes', 'Specify a valid asset type for each coin', () => {
      enforce(assetTypes).isArray()
      enforce(assetTypes?.length).equals(coins?.length)
      assetTypes?.forEach(type => enforce(type).inside(Object.values(NG_ASSET_TYPE)))
    })
    test('oracleAddresses', 'Specify an oracle address for each oracle coin', () => {
      enforce(oracleAddresses).isArray()
      enforce(oracleAddresses?.length).equals(coins?.length)
    })
    test('oracleMethods', 'Specify a no-argument function signature for each oracle coin', () => {
      enforce(oracleMethods).isArray()
      enforce(oracleMethods?.length).equals(coins?.length)
    })
    each(assetTypes ?? [], (type, index) => {
      skipWhen(type !== NG_ASSET_TYPE.ORACLE, () => {
        evmAddressValidationGroup({ evmAddress: oracleAddresses?.[index], fieldName: 'oracleAddresses' })
        test('oracleAddresses', 'Specify an oracle address for each oracle coin', () => {
          enforce(oracleAddresses?.[index]).isNotZeroAddress()
        })
        test('oracleMethods', 'Specify a no-argument function signature for each oracle coin', () => {
          enforce(oracleMethods?.[index]).matches(ORACLE_METHOD_PATTERN)
        })
      })
    })
  })
  skipWhen(poolType !== 'cryptoswap' && poolType !== 'fxswap', () => {
    const { initialPrices, implementationIndex } = params
    skipWhen(!needsBlueprint, () => {
      test('implementationIndex', 'TwoCrypto pool version is unavailable', () => {
        enforce(isTwoCryptoV31).isBoolean()
      })
    })
    test('initialPrices', 'Enter an initial price for every coin after the first', () => {
      enforce(initialPrices?.length).equals((coins?.length ?? 0) - 1)
      initialPrices?.forEach(price => validateInitialPrice(price, cryptoLimits))
    })
    skipWhen(!triCrypto, () => {
      test('implementationIndex', 'TriCrypto selects its own implementation', () => {
        enforce(implementationIndex).isNullish()
      })
    })
    skipWhen(triCrypto || implementationIndex == null, () => {
      test('implementationIndex', 'Select an implementation supported by this pool type', () => {
        enforce(implementationIndex).inside(
          {
            stableswap: [],
            fxswap: [TwoCryptoImplementation.FX_25_PERCENT, TwoCryptoImplementation.FX_REGULAR_50_PERCENT],
            cryptoswap: [
              TwoCryptoImplementation.DEFAULT,
              TwoCryptoImplementation.YB_POOLS_0_PERCENT,
              TwoCryptoImplementation.SETTABLE_ADMIN_FEE,
            ],
          }[poolType!],
        )
      })
    })
  })
})

export const validatePoolParameters = (
  params: CreatePoolParams,
  tokenCount: number | undefined,
  cryptoLimits: ReturnType<typeof getCryptoLimits>,
) => {
  const { poolType, poolName, symbol, amplification } = params
  const isTwoCryptoV31 = cryptoLimits === TWOCRYPTO_V3_LIMITS
  const limits = getPoolLimits(poolType, cryptoLimits)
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
    enforce(maybes([poolType, amplification], getContractAmplification)).matches(/^\d+$/)
    enforce(Number(amplification)).gte(limits.amplification.min).lte(limits.amplification.max)
  })

  omitWhen(poolType !== 'stableswap', () => {
    const { fee, feeMultiplier, priceOracleAveragingWindow } = params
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
  })
  omitWhen(poolType !== 'cryptoswap' && poolType !== 'fxswap', () => {
    const { gamma, midFee, outFee, allowedExtraProfit, feeGamma, adjustmentStep, movingAverageHalfTime } = params
    test('gamma', 'Enter gamma within the factory limits', () => {
      enforce(gamma).isDecimal().gte(cryptoLimits.gamma.min).lte(cryptoLimits.gamma.max)
    })
    omitWhen(!isTwoCryptoV31, () => {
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
      if (isTwoCryptoV31)
        enforce(decimalGreaterThan(allowedExtraProfit!, `${TWOCRYPTO_V3_LIMITS.allowedExtraProfit.max}`)).isFalsy()
      else enforce(allowedExtraProfit).lte(cryptoLimits.allowedExtraProfit.max)
    })
    test('feeGamma', 'Enter fee gamma within the factory limits', () => {
      const { min, max } = cryptoLimits.feeGamma
      enforce(feeGamma).isDecimal()
      if (isTwoCryptoV31) {
        enforce(feeGamma).gt(min)
        enforce(decimalGreaterThan(feeGamma!, `${max}`)).isFalsy()
      } else enforce(feeGamma).gte(min).lte(max)
    })
    test('adjustmentStep', 'Enter an adjustment step within the factory limits', () => {
      const { min, max } = cryptoLimits.adjustmentStep
      enforce(adjustmentStep).isDecimal()
      if (isTwoCryptoV31) {
        enforce(adjustmentStep).gt(min)
        enforce(decimalGreaterThan(adjustmentStep!, `${max}`)).isFalsy()
      } else enforce(adjustmentStep).gte(min).lte(max)
    })
    omitWhen(!isTwoCryptoV31, () => {
      test('adjustmentStep', 'Maximum adjustment step must be at least the minimum step', () => {
        enforce(decimalGreaterThan(allowedExtraProfit!, adjustmentStep!)).isFalsy()
      })
    })
    test('movingAverageHalfTime', 'Enter a whole half-life within the factory limits', () => {
      enforce(movingAverageHalfTime).matches(/^\d+$/)
      const seconds = Number(movingAverageHalfTime)
      enforce(seconds).gte(cryptoLimits.minMovingAverageHalfTime)
      // FXSwap and older TwoCrypto implementations limit the converted time constant.
      enforce(isTriCrypto(poolType, tokenCount) || isTwoCryptoV31 ? seconds : Math.round(seconds / Math.LN2)).lte(
        cryptoLimits.maxMovingAverageTime,
      )
    })
  })
}
