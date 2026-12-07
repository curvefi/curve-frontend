import { skipWhen, test } from 'vest'
import { ethAddress } from 'viem'
import { INVALID_POOLS_NAME_CHARACTERS } from '@/dex/constants'
import { getNetworks } from '@/dex/entities/networks'
import { TwoCryptoImplementation } from '@curvefi/api/lib/constants/twoCryptoImplementations'
import { getLib } from '@evm-ui/features/connect-wallet'
import { curveApiWithWalletValidationSuite } from '@evm-ui/queries/validation/curve-api-validation'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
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
  const isTriCrypto = poolType === 'cryptoswap' && coins?.length === 3
  const isMeta = poolType === 'stableswap' && !!params.basePool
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
    if (isMeta) enforce(coins?.length).equals(1)
    else if (poolType === 'stableswap') enforce(coins?.length).gte(2).lte(8)
    else enforce(coins?.length).inside(poolType === 'fxswap' ? [2] : [2, 3])
    enforce(new Set(coins?.map(coin => coin.toLowerCase())).size).equals(coins?.length)
    coins?.forEach(coin => {
      enforce(coin).isAddress().isNotZeroAddress()
      enforce(coin.toLowerCase()).notEquals(ethAddress.toLowerCase())
    })
  })
  const nameLimit = isTriCrypto ? 64 : 32
  const symbolLimit = isTriCrypto ? 32 : 10
  test('poolName', `Enter a pool name of at most ${nameLimit} bytes`, () => {
    enforce(poolName?.trim()).isNotEmpty()
    enforce(encoder.encode(poolName ?? '').length).lte(nameLimit)
  })
  test('poolName', `Pool name cannot contain ${INVALID_POOLS_NAME_CHARACTERS.join(', ')}`, () => {
    enforce(INVALID_POOLS_NAME_CHARACTERS.some(character => poolName?.includes(character))).equals(false)
  })
  test('symbol', `Enter an LP symbol of at most ${symbolLimit} bytes`, () => {
    enforce(symbol?.trim()).isNotEmpty()
    enforce(encoder.encode(symbol ?? '').length).lte(symbolLimit)
  })
  test('amplification', 'Enter a whole amplification within the factory limits', () => {
    enforce(amplification).matches(/^\d+$/)
    enforce(Number(amplification))
      .gte(poolType === 'stableswap' ? 1 : isTriCrypto ? 2700 : 4000)
      .lte(poolType === 'stableswap' ? 999_999 : isTriCrypto ? 270_000_000 : 4_000_000_000)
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
      enforce(fee).isDecimal({ decimal_digits: '0,8' }).gte(0).lte(1)
    })
    test('feeMultiplier', 'Enter a multiplier of at least 1 with a maximum dynamic fee of 50%', () => {
      enforce(feeMultiplier).isDecimal({ decimal_digits: '0,10' }).gte(1)
      enforce(Number(fee) * Number(feeMultiplier)).lte(50)
    })
    test('priceOracleAveragingWindow', 'Enter a positive whole number of seconds', () => {
      enforce(priceOracleAveragingWindow).matches(/^\d+$/)
      enforce(Number(priceOracleAveragingWindow)).gte(1).lte(Number.MAX_SAFE_INTEGER)
    })
    test('assetTypes', 'Specify a valid asset type for each coin', () => {
      if (assetTypes != null) {
        enforce(assetTypes.length).equals(coins?.length)
        assetTypes.forEach(type => enforce(type).inside([0, 1, 2, 3]))
      }
    })
    test('oracleAddresses', 'Specify an oracle address for each oracle coin', () => {
      if (oracleAddresses != null) enforce(oracleAddresses.length).equals(coins?.length)
      assetTypes?.forEach((type, index) => {
        if (type === 1) enforce(oracleAddresses?.[index]).isAddress().isNotZeroAddress()
      })
    })
    test('oracleMethods', 'Specify a no-argument function signature for each oracle coin', () => {
      if (oracleMethods != null) enforce(oracleMethods.length).equals(coins?.length)
      assetTypes?.forEach((type, index) => {
        if (type === 1) enforce(oracleMethods?.[index]).matches(ORACLE_METHOD_PATTERN)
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
  test('gamma', 'Enter gamma within the factory limits', () => {
    enforce(gamma)
      .isDecimal({ decimal_digits: '0,18' })
      .gte('0.00000001')
      .lte(isTriCrypto ? '0.05' : '0.199')
  })
  test('midFee', 'Enter a mid fee within the factory limits', () => {
    enforce(midFee)
      .isDecimal({ decimal_digits: '0,8' })
      .gte(isTriCrypto ? 0 : '0.005')
      .lte(100)
  })
  test('outFee', 'Out fee must be at least the mid fee and at most 100%', () => {
    enforce(outFee).isDecimal({ decimal_digits: '0,8' }).gte(midFee!).lte(100)
  })
  test('allowedExtraProfit', 'Enter allowed extra profit within the factory limits', () => {
    enforce(allowedExtraProfit)
      .isDecimal({ decimal_digits: '0,18' })
      .gte(0)
      .lte(isTriCrypto ? 1 : '0.01')
  })
  test('feeGamma', 'Enter fee gamma between 0 and 1', () => {
    enforce(feeGamma).isDecimal({ decimal_digits: '0,18' }).gte(0).lte(1)
  })
  test('adjustmentStep', 'Enter an adjustment step between 0 and 1', () => {
    enforce(adjustmentStep).isDecimal({ decimal_digits: '0,18' }).gte(0).lte(1)
  })
  test('movingAverageHalfTime', 'Enter a whole half-life within the factory limits', () => {
    enforce(movingAverageHalfTime).matches(/^\d+$/)
    enforce(Number(movingAverageHalfTime)).gte(isTriCrypto ? 60 : 1)
    // TwoCrypto receives the converted time constant, whose SDK limit is one week.
    enforce(isTriCrypto ? Number(movingAverageHalfTime) : Math.round(Number(movingAverageHalfTime) / Math.log(2))).lte(
      604800,
    )
  })
  test('initialPrices', 'Enter an initial price for every coin after the first', () => {
    enforce(initialPrices?.length).equals(isTriCrypto ? 2 : 1)
    initialPrices?.forEach(price =>
      enforce(price).isDecimal({ decimal_digits: '0,18' }).gte('0.000000000001').lte('1000000000000'),
    )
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
