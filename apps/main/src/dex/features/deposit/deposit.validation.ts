import { each, skipWhen, test } from 'vest'
import type { DepositParams, UserDepositParams } from '@/dex/features/deposit/types'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { poolValidationGroup } from '@evm-ui/queries/validation/pool-validation'
import {
  getIsSeed,
  getPoolAmounts,
  poolAmountField,
  type PoolDepositComputed,
  type PoolDepositForm,
  poolMaxAmountField,
} from '@ui/features/pool-forms/pool-form.utils'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'

const validateAmounts = ({
  amounts,
  decimals,
}: {
  amounts: DepositParams['amounts']
  decimals: PoolDepositComputed['decimals'] | null
}) => {
  test('root', 'Enter an amount to deposit', () => {
    enforce(amounts?.some(amount => +(amount ?? '0') > 0)).equals(true)
  })
  test('decimals', 'Decimals are required', () => {
    enforce(decimals).isArray().isNotEmpty()
    enforce(decimals?.every(decimal => decimal != null && decimal >= 0)).equals(true)
  })
  test('root', 'Amounts must match pool token count', () => {
    enforce(amounts?.length).equals(decimals?.length)
  })
  each(amounts ?? [], (amount, index) => {
    test(poolAmountField(index), 'Enter a valid non-negative amount', () => {
      enforce(amount).isDecimal({ decimal_digits: '0,' }).gte(0)
    })
  })
}

export const depositFormValidationSuite = createValidationSuite(
  ({ decimals, slippage, expectedLp, supply, ...values }: PoolDepositForm) => {
    const amounts = getPoolAmounts(values, decimals?.length)
    validateAmounts({ amounts, decimals })
    validateSlippage({ slippage })
    test('supply', 'Pool supply is unavailable', () => {
      enforce(supply).isDecimal().gte(0)
    })
    skipWhen(getIsSeed(supply) !== true, () => {
      test('root', 'Seed deposits require a positive amount of every coin', () => {
        amounts?.forEach(amount => enforce(amount).gt(0))
      })
    })
    test('expectedLp', 'Deposit quote must be positive', () => {
      enforce(expectedLp).isDecimal().gt(0)
    })
    each(amounts ?? [], (amount, index) => {
      const maxAmount = values[poolMaxAmountField(index)]
      skipWhen(!Number(amount), () => {
        test(poolMaxAmountField(index), 'Token balance is required', () => {
          enforce(maxAmount).isDecimal().gte(0)
        })
        skipWhen(maxAmount == null, () => {
          test(poolMaxAmountField(index), 'Insufficient token balance', () => {
            enforce(amount).lte(maxAmount!)
          })
        })
      })
    })
  },
)

export const depositQueryValidationSuite = createValidationSuite(
  ({ chainId, decimals, slippage, poolAddress, amounts }: DepositParams) => {
    poolValidationGroup({ chainId, poolAddress })
    curveApiValidationGroup({ chainId }, { requireRpc: true })
    validateAmounts({ amounts, decimals })
    validateSlippage({ slippage })
  },
)

export const userDepositParamsValidationSuite = createValidationSuite(
  ({ userAddress, ...params }: UserDepositParams) => {
    depositQueryValidationSuite.run(params)
    evmAddressValidationGroup({ evmAddress: userAddress })
  },
)
