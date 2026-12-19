import { each, skipWhen, test } from 'vest'
import { ethAddress } from 'viem'
import { NG_ASSET_TYPE } from '@/dex/components/PageCreatePool/constants'
import { INVALID_POOLS_NAME_CHARACTERS } from '@/dex/constants'
import { getNetworks } from '@/dex/entities/networks'
import { TwoCryptoImplementation } from '@curvefi/api/lib/constants/twoCryptoImplementations'
import { getLib } from '@evm-ui/features/connect-wallet'
import { curveApiWithWalletValidationSuite } from '@evm-ui/queries/validation/curve-api-validation'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { maybes, type Nullish } from '@primitives/objects.utils'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { getContractAmplification } from './create-pool-query.helpers'
import {
  getCryptoLimits,
  getPoolLimits,
  getSupportedTokenCounts,
  isTriCrypto,
  METAPOOL_NEW_TOKEN_COUNT,
  METAPOOL_TOKEN_COUNT,
  POOL_TOKEN_COUNTS,
  STABLE_NG_LIMITS,
} from './create-pool.constants'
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

export const validateInitialPrice = (price: string | Nullish, { initialPrice }: ReturnType<typeof getCryptoLimits>) =>
  enforce(price).isDecimal().gte(initialPrice.min).lte(initialPrice.max)

export const createPoolValidationSuite = createValidationSuite((params: CreatePoolParams) => {
  const { userAddress, coins, poolType } = params
  const triCrypto = isTriCrypto(poolType, coins?.length)
  const isMeta = poolType === 'stableswap' && !!params.basePool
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
  validatePoolParameters(params, coins?.length)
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
        test('oracleAddresses', 'Specify an oracle address for each oracle coin', () => {
          enforce(oracleAddresses?.[index]).isAddress().isNotZeroAddress()
        })
        test('oracleMethods', 'Specify a no-argument function signature for each oracle coin', () => {
          enforce(oracleMethods?.[index]).matches(ORACLE_METHOD_PATTERN)
        })
      })
    })
  })
  skipWhen(poolType !== 'cryptoswap' && poolType !== 'fxswap', () => {
    const { initialPrices, implementationIndex } = params
    const cryptoLimits = getCryptoLimits(poolType, coins?.length)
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

export const validatePoolParameters = (params: CreatePoolParams, tokenCount: number | undefined) => {
  const { poolType, poolName, symbol, amplification } = params
  const cryptoLimits = getCryptoLimits(poolType, tokenCount)
  const limits = getPoolLimits(poolType, tokenCount)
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

  skipWhen(poolType !== 'stableswap', () => {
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
  skipWhen(poolType !== 'cryptoswap' && poolType !== 'fxswap', () => {
    const { gamma, midFee, outFee, allowedExtraProfit, feeGamma, adjustmentStep, movingAverageHalfTime } = params
    test('gamma', 'Enter gamma within the factory limits', () => {
      enforce(gamma).isDecimal().gte(cryptoLimits.gamma.min).lte(cryptoLimits.gamma.max)
    })
    test('midFee', 'Enter a mid fee within the factory limits', () => {
      enforce(midFee).isDecimal().gte(cryptoLimits.midFee.min).lte(cryptoLimits.midFee.max)
    })
    test('outFee', 'Out fee must be at least the mid fee and at most 100%', () => {
      enforce(outFee).isDecimal().gte(midFee!).lte(cryptoLimits.outFee.max)
    })
    test('allowedExtraProfit', 'Enter allowed extra profit within the factory limits', () => {
      enforce(allowedExtraProfit)
        .isDecimal()
        .gte(cryptoLimits.allowedExtraProfit.min)
        .lte(cryptoLimits.allowedExtraProfit.max)
    })
    test('feeGamma', 'Enter fee gamma between 0 and 1', () => {
      enforce(feeGamma).isDecimal().gte(cryptoLimits.feeGamma.min).lte(cryptoLimits.feeGamma.max)
    })
    test('adjustmentStep', 'Enter an adjustment step between 0 and 1', () => {
      enforce(adjustmentStep).isDecimal().gte(cryptoLimits.adjustmentStep.min).lte(cryptoLimits.adjustmentStep.max)
    })
    test('movingAverageHalfTime', 'Enter a whole half-life within the factory limits', () => {
      enforce(movingAverageHalfTime).matches(/^\d+$/)
      enforce(Number(movingAverageHalfTime)).gte(cryptoLimits.minMovingAverageHalfTime)
      // TwoCrypto receives the converted time constant, whose SDK limit is one week.
      enforce(
        isTriCrypto(poolType, tokenCount)
          ? Number(movingAverageHalfTime)
          : Math.round(Number(movingAverageHalfTime) / Math.LN2),
      ).lte(cryptoLimits.maxMovingAverageTime)
    })
  })
}
