import { group, test } from 'vest'
import { requireLib } from '@evm-ui/features/connect-wallet'
import { curveApiValidationGroup } from '@evm-ui/queries/validation/curve-api-validation'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { BridgeForm, BridgeParams } from '../types'

const validateAmountGroup = ({ amount, min, max, walletBalance }: BridgeForm) =>
  group('amountValidation', () => {
    test('amount', 'Bridge amount must be greater than zero', () => {
      enforce(amount).isNumeric().gt(0)
    })
    test('min', `Bridge amount cannot be less than min amount (${min} crvUSD)`, () => {
      enforce(min).isNotNullish()
      if (amount != null) enforce(min).lte(amount)
    })
    test('max', `Bridge amount cannot exceed max amount (${max} crvUSD)`, () => {
      enforce(max).isNotNullish()
      if (amount != null) enforce(max).gte(amount)
    })
    test('walletBalance', 'Bridge amount cannot exceed wallet balance', () => {
      enforce(walletBalance).isNotNullish()
      if (amount != null) enforce(walletBalance).gte(amount)
    })
  })

export const validateSupportedNetworkGroup = ({ chainId }: Pick<BridgeParams, 'chainId'>): void => {
  group('supportedNetwork', () => {
    test('chainId', 'ChainId is not supported by FastBridge', () => {
      enforce(
        requireLib('curveApi')
          .fastBridge.getSupportedNetworks()
          .map(({ chainId }) => chainId)
          .includes(chainId ?? 0),
      ).isTruthy()
    })
  })
}

export const bridgeFormValidationSuite = createValidationSuite(validateAmountGroup)

export const bridgeMutationValidationSuite = createValidationSuite(
  (params: BridgeForm & Pick<BridgeParams, 'chainId'>) => {
    chainValidationGroup(params)
    curveApiValidationGroup(params)
    validateAmountGroup(params)
  },
)

/** For actual contract execution (including approve)  */
export const bridgeValidationSuite = createValidationSuite((params: BridgeParams) => {
  chainValidationGroup(params)
  curveApiValidationGroup(params, { requireRpc: true })
  evmAddressValidationGroup({ evmAddress: params.userAddress })

  test('amount', 'Amount cannot be empty', () => {
    enforce(params.amount).isNumeric().gte(0)
  })
})
