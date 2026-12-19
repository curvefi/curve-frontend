import { each, skipWhen, test } from 'vest'
import { validateDepositBalance } from '@/dex/features/deposit/deposit.validation'
import { getCryptoLimits } from '@/dex/queries/create-pool/create-pool.constants'
import { validateInitialPrice, validatePoolParameters } from '@/dex/queries/create-pool/create-pool.validation'
import {
  createPoolInitialPriceField,
  createPoolTokenField,
  getCreatePoolInitialPriceIndices,
  getCreatePoolTokens,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolComputed, CreatePoolInputs } from '@ui/features/create-pool/types'
import { poolAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'

export const createPoolFormValidationSuite = createValidationSuite((values: CreatePoolInputs & CreatePoolComputed) => {
  const { tokenCount, poolType, addLiquidity } = values
  const tokens = getCreatePoolTokens(values, tokenCount)
  each(tokens, (token, index) => {
    test(createPoolTokenField(index), 'Select a token', () => {
      enforce(token?.address).isNotEmpty()
    })
    skipWhen(!addLiquidity, () => {
      const field = poolAmountField(index)
      test(field, 'Enter a positive amount within the token precision', () => {
        enforce(values[field])
          .isDecimal({ decimal_digits: `0,${token?.decimals ?? 0}` })
          .gt(0)
      })
      validateDepositBalance(values, values[field], index)
    })
  })
  skipWhen(!('isSeed' in values), () => {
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
  skipWhen(!values.basePool_1, () => {
    test('poolType', 'Metapools require Stableswap', () => {
      enforce(poolType).equals('stableswap')
    })
  })
  skipWhen(poolType !== 'cryptoswap' && poolType !== 'fxswap', () => {
    const limits = getCryptoLimits(poolType, tokenCount)
    each(getCreatePoolInitialPriceIndices(tokenCount), index => {
      const field = createPoolInitialPriceField(index)
      test(field, 'Enter an initial price within the factory limits', () => {
        validateInitialPrice(values[field], limits)
      })
    })
  })
  validatePoolParameters(values, tokenCount)
})
