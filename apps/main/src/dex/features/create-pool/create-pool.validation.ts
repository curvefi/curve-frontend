import { each, omitWhen, test } from 'vest'
import { ORACLE_DECIMALS } from '@/dex/components/PageCreatePool/constants'
import { validateDepositBalance } from '@/dex/features/deposit/deposit.validation'
import { getCryptoLimits, TWOCRYPTO_TOKEN_COUNT } from '@/dex/queries/create-pool/create-pool.constants'
import {
  ORACLE_METHOD_PATTERN,
  validateInitialPrice,
  validatePoolParameters,
} from '@/dex/queries/create-pool/create-pool.validation'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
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
  createPoolTokenField,
  getCreatePoolInitialPriceIndices,
  getCreatePoolTokens,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolFormValues } from '@ui/features/create-pool/types'
import { poolAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'

export const createPoolFormValidationSuite = createValidationSuite((values: CreatePoolFormValues) => {
  const { tokenCount, poolType, addLiquidity, isTwoCryptoV31 } = values
  const limits = getCryptoLimits(poolType, tokenCount, isTwoCryptoV31)
  const tokens = getCreatePoolTokens(values, tokenCount)
  const checkAssets = poolType && POOL_TYPES[poolType].supportsTokenOracles && !('isSeed' in values)

  each(tokens, (token, index) => {
    test(createPoolTokenField(index), 'Select a token', () => {
      enforce(token?.address).isNotEmpty()
    })

    omitWhen(!checkAssets || !token || !!token.basePool, () => {
      const rate = createPoolAssetRateField(index)
      test(rate, 'A positive token rate is required', () => {
        enforce(values[rate]).isDecimal().gt(0)
      })
      omitWhen(values[createPoolAssetTypeField(index)] !== 'oracle', () => {
        const address = createPoolOracleAddressField(index)
        const method = createPoolOracleMethodField(index)
        const decimals = createPoolOracleDecimalsField(index)
        const acknowledged = createPoolOracleAcknowledgedField(index)
        evmAddressValidationGroup({ fieldName: address, evmAddress: values[address] })
        test(address, 'Enter a non-zero oracle address', () => {
          enforce(values[address]).isNotZeroAddress()
        })
        test(method, 'Enter a no-argument method such as exchangeRate()', () => {
          enforce(values[method]).matches(ORACLE_METHOD_PATTERN)
        })
        const precision = values[decimals]
        omitWhen(precision === null, () => {
          test(decimals, `The oracle must report ${ORACLE_DECIMALS} decimals (reported ${precision})`, () => {
            enforce(precision).equals(ORACLE_DECIMALS)
          })
        })
        omitWhen(!!values[createPoolOracleApprovedField(index)], () => {
          test(acknowledged, 'Acknowledge the unverified oracle', () => {
            enforce(values[acknowledged]).equals(true)
          })
        })
      })
    })

    omitWhen(!addLiquidity, () => {
      const field = poolAmountField(index)
      test(field, 'Enter a positive amount within the token precision', () => {
        enforce(values[field])
          .isDecimal({ decimal_digits: `0,${token?.decimals ?? 0}` })
          .gt(0)
      })
      validateDepositBalance(values, values[field], index)
    })
  })
  omitWhen(!('isSeed' in values), () => {
    test('decimals', 'Token decimals are required', () => {
      enforce(values.decimals?.length).equals(tokenCount)
    })
    test('isSeed', 'The pool already has liquidity', () => {
      enforce(values.isSeed).equals(true)
    })
    test('expectedLp', 'Deposit quote must be positive', () => {
      enforce(values.expectedLp).isDecimal().gt(0)
    })
  })
  test('poolType', 'Select a pool type', () => {
    enforce(poolType).isNotEmpty()
  })
  omitWhen(!values.basePool_1, () => {
    test('poolType', 'Metapools require Stableswap', () => {
      enforce(poolType).equals('stableswap')
    })
  })
  omitWhen(poolType !== 'cryptoswap' || tokenCount !== TWOCRYPTO_TOKEN_COUNT, () => {
    test('isTwoCryptoV31', 'TwoCrypto pool version is unavailable', () => {
      enforce(isTwoCryptoV31).isBoolean()
    })
  })
  omitWhen(poolType !== 'cryptoswap' && poolType !== 'fxswap', () => {
    each(getCreatePoolInitialPriceIndices(tokenCount), index => {
      const field = createPoolInitialPriceField(index)
      test(field, 'Enter an initial price within the factory limits', () => {
        validateInitialPrice(values[field], limits)
      })
    })
  })
  validatePoolParameters(values, tokenCount, limits)
})
